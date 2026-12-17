"use strict";
Object.defineProperty(exports, "__esModule", { value: true });

const crypto = require("crypto");
const { jidNormalizedUser, jidDecode } = require("../WABinary");
const { generateMessageID, Personas } = require("./generics");
const { ActivityLogger } = require("./activity-logger");
const { getMediaInfo } = require("./media-info");
const { TaskQueue } = require("./task-queue");
const { ApiBridge, forwardToWebhook } = require("./api-bridge");

// In-memory cache for anti-delete & optimization
const messageCache = new Map();
const deletedMessages = new Map();
const CACHE_LIMIT = 2000;

let sharp;
try {
    sharp = require("sharp");
} catch (e) {}

// Prototype-based high-performance helpers to avoid closure overhead
const MessageHelpers = {
    reply(text, options = {}) { return this._conn.sendMessage(this.chat, { text }, { quoted: this, ...options }); },
    react(emoji) { return this._conn.sendMessage(this.chat, { react: { text: emoji, key: this.key } }); },
    edit(text, options = {}) { return this._conn.msg.editMessage(this.chat, this.key, text, { quoted: this, ...options }); },
    replyEdit(text, options = {}) { return this.edit(text, options); },
    forward(jid, options = {}) { return this._conn.sendMessage(jid, { forward: this }, { ...options }); },
    replyImage(urlOrBuffer, caption = "", options = {}) { return this._conn.sendMessage(this.chat, { image: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer, caption }, { quoted: this, ...options }); },
    replyVideo(urlOrBuffer, caption = "", options = {}) { return this._conn.sendMessage(this.chat, { video: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer, caption }, { quoted: this, ...options }); },
    replyAudio(urlOrBuffer, ptt = false, options = {}) { return this._conn.sendMessage(this.chat, { audio: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer, ptt }, { quoted: this, ...options }); },
    replyDocument(urlOrBuffer, fileName, options = {}) { return this._conn.sendMessage(this.chat, { document: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer, fileName }, { quoted: this, ...options }); },
    replyWithTyping(text, options = {}, duration = 1000) { return this._conn.sendMessage(this.chat, { text }, { simulateTyping: duration, quoted: this, ...options }); },
    replyWithVN(urlOrBuffer, options = {}, duration = 1500) { return this._conn.sendMessage(this.chat, { audio: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer, ptt: true }, { simulateRecording: duration, quoted: this, ...options }); },
    
    replyInvoice(data, options = {}) { return this._conn.msg.sendInvoice(this.chat, data, { quoted: this, ...options }); },
    replyOrder(data, options = {}) { return this._conn.msg.sendOrder(this.chat, data, { quoted: this, ...options }); },
    replyComment(text, options = {}) { return this._conn.msg.sendComment(this.chat, text, this.key, { quoted: this, ...options }); },
    replyPollResult(votes, options = {}) { return this._conn.msg.sendPollResult(this.chat, votes, { quoted: this, ...options }); },
    replyQuizPoll(name, values, correctAnswerIndex = 0, options = {}) { return this._conn.msg.sendQuizPoll(this.chat, name, values, correctAnswerIndex, { quoted: this, ...options }); },
    replyPollResultSnapshot(name, votes, pollType = 0, options = {}) { return this._conn.msg.sendPollResultSnapshot(this.chat, name, votes, pollType, { quoted: this, ...options }); },
    replyNewsletterAdminInvite(invite, options = {}) { return this._conn.msg.sendNewsletterAdminInvite(this.chat, invite, { quoted: this, ...options }); },
    replyStatusMusic(text, music, options = {}) { return this._conn.msg.sendStatusMusic(text, music, { quoted: this, ...options }); },
    replyStatusWearable(text, glassesType = "RAY_BAN_META_GLASSES", options = {}) { return this._conn.msg.sendStatusWearable(text, glassesType, { quoted: this, ...options }); },
    replyStatusCloseFriends(content, options = {}) { return this._conn.msg.sendStatusCloseFriends(content, { quoted: this, ...options }); },
    replyStatusNotification(originalKey, notificationType = 2, options = {}) { return this._conn.msg.sendStatusNotification(this.chat, this.key, originalKey, notificationType, { quoted: this, ...options }); },
    replyStatusMention(quotedStatus, options = {}) { return this._conn.msg.sendStatusMention(this.chat, quotedStatus, { quoted: this, ...options }); },
    replyStatusStickerInteraction(stickerKey = "", type = 1, options = {}) { return this._conn.msg.sendStatusStickerInteraction(this.chat, this.key, stickerKey, type, { quoted: this, ...options }); },
    replyStatusQuestionAnswer(answerText, options = {}) { return this._conn.msg.sendStatusQuestionAnswer(this.chat, this.key, answerText, { quoted: this, ...options }); },
    replyStatusQuotedMessage(text, type = 1, thumbnail = null, options = {}) { return this._conn.msg.sendStatusQuotedMessage(this.chat, text, this.key, type, thumbnail, { quoted: this, ...options }); },
    replyPaymentRequest(amount, currency = "IDR", expirationSeconds = 86400, options = {}) { return this._conn.msg.sendPaymentRequest(this.chat, amount, currency, expirationSeconds, { quoted: this, ...options }); },
    replyDeclinePaymentRequest(requestKey, options = {}) { return this._conn.msg.declinePaymentRequest(this.chat, requestKey || this.key, options); },
    replyCancelPaymentRequest(requestKey, options = {}) { return this._conn.msg.cancelPaymentRequest(this.chat, requestKey || this.key, options); },
    replyGroupInvite(inviteCode, groupJid, groupName, caption = "", expirationInSeconds = 259200, thumbnail = null, options = {}) { return this._conn.msg.sendGroupInvite(this.chat, inviteCode, groupJid, groupName, caption, expirationInSeconds, thumbnail, { quoted: this, ...options }); },
    replyRequestPhoneNumber(options = {}) { return this._conn.msg.requestPhoneNumber(this.chat, { quoted: this, ...options }); },
    replyPlaceholder(type = 0, options = {}) { return this._conn.msg.sendPlaceholder(this.chat, type, { quoted: this, ...options }); },
    replyProduct(owner, data, options = {}) { return this._conn.msg.sendProduct(this.chat, owner, data, { quoted: this, ...options }); },
    replyCatalog(businessOwnerJid, title, description, imageOrUrl = null, options = {}) { return this._conn.msg.sendCatalog(this.chat, businessOwnerJid, title, description, imageOrUrl, { quoted: this, ...options }); },
    sendCatalog(businessOwnerJid, title, description, imageOrUrl = null, options = {}) { return this.replyCatalog(businessOwnerJid, title, description, imageOrUrl, options); },
    replyProductList(title, text, footer, buttonText, sections = [], businessOwnerJid = "", options = {}) { return this._conn.msg.sendProductList(this.chat, title, text, footer, buttonText, sections, businessOwnerJid, { quoted: this, ...options }); },
    sendProductList(title, text, footer, buttonText, sections = [], businessOwnerJid = "", options = {}) { return this.replyProductList(title, text, footer, buttonText, sections, businessOwnerJid, options); },
    replyLiveLocation(lat, lng, options = {}) { return this._conn.msg.sendLiveLocation(this.chat, { degreesLatitude: lat, degreesLongitude: lng }, { quoted: this, ...options }); },
    replyCallLog(data, options = {}) { return this._conn.msg.sendCallLog(this.chat, data, { quoted: this, ...options }); },
    replyStickerPack(pack, options = {}) { return this._conn.msg.sendStickerPack(this.chat, pack, { quoted: this, ...options }); },
    pin(duration = 86400, options = {}) { return this._conn.msg.pinMessage(this.chat, this.key, duration, { quoted: this, ...options }); },
    unpin(options = {}) { return this._conn.msg.unpinMessage(this.chat, this.key, { quoted: this, ...options }); },
    keep(options = {}) { return this._conn.msg.keepMessage(this.chat, this.key, 1, { quoted: this, ...options }); },
    undoKeep(options = {}) { return this._conn.msg.keepMessage(this.chat, this.key, 2, { quoted: this, ...options }); },
    replyQuestion(text, key, options = {}) { return this._conn.msg.replyQuestion(this.chat, text, key || this.key, { quoted: this, ...options }); },
    replySendQuestion(content, options = {}) { return this._conn.msg.sendQuestion(this.chat, content, { quoted: this, ...options }); },
    sendQuestion(content, options = {}) { return this.replySendQuestion(content, options); },
    replySendQuestionReply(content, options = {}) { return this._conn.msg.sendQuestionReply(this.chat, content, { quoted: this, ...options }); },
    sendQuestionReply(content, options = {}) { return this.replySendQuestionReply(content, options); },
    replySurvey(survey, options = {}) { return this._conn.msg.sendSurvey(this.chat, survey, { quoted: this, ...options }); },
    replyStatusQuestion(text, options = {}) { return this._conn.msg.sendStatusQuestion(text, { quoted: this, ...options }); },
    replyVideoNote(urlOrBuffer, options = {}) { return this._conn.msg.sendVideoNote(this.chat, urlOrBuffer, { quoted: this, ...options }); },
    replyImagePoll(name, optionsArray, options = {}) { return this._conn.msg.sendImagePoll(this.chat, name, optionsArray, { quoted: this, ...options }); },
    replyAIReminder(text, timestampMs, frequency = 1, options = {}) { return this._conn.msg.sendAIReminder(this.chat, text, timestampMs, frequency, { quoted: this, ...options }); },
    replyLottieSticker(urlOrBuffer, options = {}) { return this._conn.msg.sendLottieSticker(this.chat, urlOrBuffer, { quoted: this, ...options }); },
    replyAiSticker(urlOrBuffer, options = {}) { return this._conn.msg.sendAiSticker(this.chat, urlOrBuffer, { quoted: this, ...options }); },
    sendAiSticker(urlOrBuffer, options = {}) { return this.replyAiSticker(urlOrBuffer, options); },
    replySticker(content, options = {}) { return this._conn.msg.sendSticker(this.chat, content, { quoted: this, ...options }); },
    sendSticker(content, options = {}) { return this.replySticker(content, options); },
    replyGroupEvent(event, options = {}) { return this._conn.msg.sendGroupEvent(this.chat, event, { quoted: this, ...options }); },
    replyAlbum(medias, options = {}) { return this._conn.msg.sendAlbum(this.chat, medias, { quoted: this, ...options }); },

    sendQuizPoll(name, values, correctAnswerIndex = 0, options = {}) { return this.replyQuizPoll(name, values, correctAnswerIndex, options); },
    sendPollResultSnapshot(name, votes, pollType = 0, options = {}) { return this.replyPollResultSnapshot(name, votes, pollType, options); },
    sendNewsletterAdminInvite(invite, options = {}) { return this.replyNewsletterAdminInvite(invite, options); },
    sendStatusMusic(text, music, options = {}) { return this.replyStatusMusic(text, music, options); },
    sendStatusWearable(text, glassesType = "RAY_BAN_META_GLASSES", options = {}) { return this.replyStatusWearable(text, glassesType, options); },
    sendStatusCloseFriends(content, options = {}) { return this.replyStatusCloseFriends(content, options); },
    sendStatusNotification(originalKey, notificationType = 2, options = {}) { return this.replyStatusNotification(originalKey, notificationType, options); },
    sendStatusMention(quotedStatus, options = {}) { return this.replyStatusMention(quotedStatus, options); },
    sendStatusStickerInteraction(stickerKey = "", type = 1, options = {}) { return this.replyStatusStickerInteraction(stickerKey, type, options); },
    sendStatusQuestionAnswer(answerText, options = {}) { return this.replyStatusQuestionAnswer(answerText, options); },
    sendStatusQuotedMessage(text, type = 1, thumbnail = null, options = {}) { return this.replyStatusQuotedMessage(text, type, thumbnail, options); },
    sendPaymentRequest(amount, currency = "IDR", expirationSeconds = 86400, options = {}) { return this.replyPaymentRequest(amount, currency, expirationSeconds, options); },
    declinePaymentRequest(requestKey, options = {}) { return this.replyDeclinePaymentRequest(requestKey, options); },
    cancelPaymentRequest(requestKey, options = {}) { return this.replyCancelPaymentRequest(requestKey, options); },
    sendGroupInvite(inviteCode, groupJid, groupName, caption = "", expirationInSeconds = 259200, thumbnail = null, options = {}) { return this.replyGroupInvite(inviteCode, groupJid, groupName, caption, expirationInSeconds, thumbnail, options); },
    requestPhoneNumber(options = {}) { return this.replyRequestPhoneNumber(options); },
    sendPlaceholder(type = 0, options = {}) { return this.replyPlaceholder(type, options); },
    sendGroupEvent(event, options = {}) { return this.replyGroupEvent(event, options); },
    sendAlbum(medias, options = {}) { return this.replyAlbum(medias, options); },
    pinMessage(duration = 86400, options = {}) { return this.pin(duration, options); },
    keepMessage(type = 1, options = {}) { return type === 1 ? this.keep(options) : this.undoKeep(options); },

    replyNewsletterFollowerInvite(invite, options = {}) { return this._conn.msg.sendNewsletterFollowerInvite(this.chat, invite, { quoted: this, ...options }); },
    sendNewsletterFollowerInvite(invite, options = {}) { return this.replyNewsletterFollowerInvite(invite, options); },
    replyContact(contact, options = {}) { return this._conn.msg.sendContact(this.chat, contact, { quoted: this, ...options }); },
    sendContact(contact, options = {}) { return this.replyContact(contact, options); },
    replyContactsArray(contacts, displayName = "", options = {}) { return this._conn.msg.sendContactsArray(this.chat, contacts, displayName, { quoted: this, ...options }); },
    sendContactsArray(contacts, displayName = "", options = {}) { return this.replyContactsArray(contacts, displayName, options); },
    replyLocation(location, options = {}) { return this._conn.msg.sendLocation(this.chat, location, { quoted: this, ...options }); },
    sendLocation(location, options = {}) { return this.replyLocation(location, options); },
    replyPaymentInvite(type = 1, options = {}) { return this._conn.msg.sendPaymentInvite(this.chat, type, { quoted: this, ...options }); },
    sendPaymentInvite(type = 1, options = {}) { return this.replyPaymentInvite(type, options); },
    replyBCall(bcall, options = {}) { return this._conn.msg.bcall(this.chat, bcall, { quoted: this, ...options }); },
    sendBCall(bcall, options = {}) { return this.replyBCall(bcall, options); },
    replyList(title, text, footer, buttonText, sections, options = {}) { return this._conn.msg.list(this.chat, title, text, footer, buttonText, sections, { quoted: this, ...options }); },
    sendList(title, text, footer, buttonText, sections, options = {}) { return this.replyList(title, text, footer, buttonText, sections, options); },
    replyCarousel(cards, options = {}) { return this._conn.msg.carousel(this.chat, cards, { quoted: this, ...options }); },
    sendCarousel(cards, options = {}) { return this.replyCarousel(cards, options); },
    replyInteractiveButtons(title, text, footer, buttonsList, options = {}) { return this._conn.msg.interactiveButtons(this.chat, title, text, footer, buttonsList, { quoted: this, ...options }); },
    sendInteractiveButtons(title, text, footer, buttonsList, options = {}) { return this.replyInteractiveButtons(title, text, footer, buttonsList, options); },
    replyBotInvoke(text, options = {}) { return this._conn.msg.sendBotInvoke(this.chat, text, { quoted: this, ...options }); },
    sendBotInvoke(text, options = {}) { return this.replyBotInvoke(text, options); },
    replyBotTask(text, options = {}) { return this._conn.msg.sendBotTask(this.chat, text, { quoted: this, ...options }); },
    sendBotTask(text, options = {}) { return this.replyBotTask(text, options); },
    replyChannelForward(content, channelJid, channelName, serverMessageId = 1, options = {}) { return this._conn.msg.sendChannelForward(this.chat, content, channelJid, channelName, serverMessageId, { quoted: this, ...options }); },
    sendChannelForward(content, channelJid, channelName, serverMessageId = 1, options = {}) { return this.replyChannelForward(content, channelJid, channelName, serverMessageId, options); },
    replyBotForwarded(content, options = {}) { return this._conn.msg.sendBotForwardedMessage(this.chat, content, { quoted: this, ...options }); },
    sendBotForwarded(content, options = {}) { return this.replyBotForwarded(content, options); },
    replyEventCover(eventMessageKey, imagePathOrBuffer, options = {}) { return this._conn.msg.sendEventCoverImage(this.chat, eventMessageKey, imagePathOrBuffer, { quoted: this, ...options }); },
    sendEventCover(eventMessageKey, imagePathOrBuffer, options = {}) { return this.replyEventCover(eventMessageKey, imagePathOrBuffer, options); },
    replyGroupMentioned(groupJid, text = "", options = {}) { return this._conn.msg.sendGroupMentionedMessage(this.chat, groupJid, text, { quoted: this, ...options }); },
    sendGroupMentioned(groupJid, text = "", options = {}) { return this.replyGroupMentioned(groupJid, text, options); },
    likeStatus(emoji = "❤️") { return this._conn.msg.likeStatus(this.key, emoji); },
    replyShop(shopId, surface = 3, title = "", text = "", footer = "", options = {}) { return this._conn.msg.sendShopMessage(this.chat, shopId, surface, title, text, footer, { quoted: this, ...options }); },
    sendShop(shopId, surface = 3, title = "", text = "", footer = "", options = {}) { return this.replyShop(shopId, surface, title, text, footer, options); },
    replyCollection(bizJid, collectionId, title = "", text = "", footer = "", options = {}) { return this._conn.msg.sendCollectionMessage(this.chat, bizJid, collectionId, title, text, footer, { quoted: this, ...options }); },
    sendCollection(bizJid, collectionId, title = "", text = "", footer = "", options = {}) { return this.replyCollection(bizJid, collectionId, title, text, footer, options); },
    replyPaymentReceipt(amount, currency = "IDR", noteText = "", requestMessageKey = null, options = {}) { return this._conn.msg.sendPaymentReceipt(this.chat, amount, currency, noteText, requestMessageKey, { quoted: this, ...options }); },
    sendPaymentReceipt(amount, currency = "IDR", noteText = "", requestMessageKey = null, options = {}) { return this.replyPaymentReceipt(amount, currency, noteText, requestMessageKey, options); },
    
    replyEncEventResponse(eventKey, options = {}) { return this._conn.msg.sendEncEventResponse(this.chat, eventKey, { quoted: this, ...options }); },
    sendEncEventResponse(eventKey, options = {}) { return this.replyEncEventResponse(eventKey, options); },
    replyEncComment(targetKey, options = {}) { return this._conn.msg.sendEncComment(this.chat, targetKey, { quoted: this, ...options }); },
    sendEncComment(targetKey, options = {}) { return this.replyEncComment(targetKey, options); },
    replySecretEncrypted(targetKey, secretEncType = 1, options = {}) { return this._conn.msg.sendSecretEncrypted(this.chat, targetKey, secretEncType, { quoted: this, ...options }); },
    sendSecretEncrypted(targetKey, secretEncType = 1, options = {}) { return this.replySecretEncrypted(targetKey, secretEncType, options); },
    replyPollV4(poll, options = {}) { return this._conn.msg.sendPollV4(this.chat, poll, { quoted: this, ...options }); },
    sendPollV4(poll, options = {}) { return this.replyPollV4(poll, options); },
    replyPollResultSnapshotV3(name, votes, pollType = 0, options = {}) { return this._conn.msg.sendPollResultSnapshotV3(this.chat, name, votes, pollType, { quoted: this, ...options }); },
    sendPollResultSnapshotV3(name, votes, pollType = 0, options = {}) { return this.replyPollResultSnapshotV3(name, votes, pollType, options); },
    replyStatusAddYours(content, options = {}) { return this._conn.msg.sendStatusAddYours(content, { quoted: this, ...options }); },
    sendStatusAddYours(content, options = {}) { return this.replyStatusAddYours(content, options); },
    replyStatusGroupStatus(content, options = {}) { return this._conn.msg.sendStatusGroupStatus(content, { quoted: this, ...options }); },
    sendStatusGroupStatus(content, options = {}) { return this.replyStatusGroupStatus(content, options); },
    replyStatusGroupStatusV2(content, options = {}) { return this._conn.msg.sendStatusGroupStatusV2(content, { quoted: this, ...options }); },
    sendStatusGroupStatusV2(content, options = {}) { return this.replyStatusGroupStatusV2(content, options); },
    replyStatusGroupMention(content, options = {}) { return this._conn.msg.sendStatusGroupMention(content, { quoted: this, ...options }); },
    sendStatusGroupMention(content, options = {}) { return this.replyStatusGroupMention(content, options); },
    replyAssociatedChild(content, options = {}) { return this._conn.msg.sendAssociatedChild(this.chat, content, { quoted: this, ...options }); },
    sendAssociatedChild(content, options = {}) { return this.replyAssociatedChild(content, options); },

    replyTable(title, rows, opt = {}) { return this.aiTable(title, rows, opt); },
    replyCode(language, code, opt = {}) { return this.aiCode(language, code, opt); },
    replyReels(mainText, reels, opt = {}) { return this.aiReels(mainText, reels, opt); },
    replyGridImage(imgs, grid, opt) { return this._conn.msg.aiGridImage(this.chat, imgs, grid, { quoted: this, ...opt }); },
    replyInlineImage(url, txt, align, link, opt) { return this._conn.msg.aiInlineImage(this.chat, url, txt, align, link, { quoted: this, ...opt }); },
    replyDynamic(url, isGif = false, loopCount = 0, opt = {}) { return this.aiDynamic(url, isGif, loopCount, opt); },
    replyLatex(text, formulas, opt = {}) { return this.aiLatex(text, formulas, opt); },
    replyMap(lat, lng, annots, opt) { return this._conn.msg.aiMap(this.chat, lat, lng, annots, { quoted: this, ...opt }); },
    replyThinking(description, steps, opt = {}) { return this.aiThinking(description, steps, opt); },
    replyModel(text, modelType = 1, modelName = "Llama 3", opt = {}) { return this.aiModel(text, modelType, modelName, opt); },
    replyPrompts(text, prompts, opt = {}) { return this.aiPrompts(text, prompts, opt); },
    replyMemory(addedFacts = [], removedFacts = [], disclaimer = "", opt = {}) { return this.aiMemory("", addedFacts, removedFacts, disclaimer, opt); },
    replyQuota(remainingQuota, expirationSecs = 86400, opt = {}) { return this.aiQuota("", remainingQuota, expirationSecs, opt); },
    replyImagineMetadata(imagineType = 1, opt = {}) { return this.aiImagineMetadata("", imagineType, opt); },
    replyProgress(description, steps = [], opt = {}) { return this.aiProgress(description, steps, opt); },
    replyMessageOrigin(text = "", opt = {}) { return this.aiMessageOrigin(text, opt); },
    replySources(text = "", sources = [], opt = {}) {
        if (Array.isArray(text)) {
            sources = text;
            text = "";
        }
        return this.aiSources(text, sources, opt);
    },
    replyProductCarousel(products, opt = {}) { return this.productCarousel(products, opt); },
    
    aiIncognito(text, options = {}) { return this._conn.aiIncognito(this.chat, text, { quoted: this, ...options }); },
    replyIncognito(text, options = {}) { return this.aiIncognito(text, options); },
    aiRegenerate(targetKey, timestampMs = Date.now(), options = {}) { return this._conn.aiRegenerate(this.chat, targetKey, timestampMs, { quoted: this, ...options }); },
    replyRegenerate(targetKey, timestampMs = Date.now(), options = {}) { return this.aiRegenerate(targetKey, timestampMs, options); },
    aiTransparency(text, disclaimerText, hcaId = "", type = 1, options = {}) { return this._conn.aiTransparency(this.chat, text, disclaimerText, hcaId, type, { quoted: this, ...options }); },
    replyTransparency(text, disclaimerText, hcaId = "", type = 1, options = {}) { return this.aiTransparency(text, disclaimerText, hcaId, type, options); },
    aiAgeCollection(text, eligible = true, shouldTrigger = false, type = 0, options = {}) { return this._conn.aiAgeCollection(this.chat, text, eligible, shouldTrigger, type, { quoted: this, ...options }); },
    replyAgeCollection(text, eligible = true, shouldTrigger = false, type = 0, options = {}) { return this.aiAgeCollection(text, eligible, shouldTrigger, type, options); },
    aiVerification(text, proofs = [], options = {}) { return this._conn.aiVerification(this.chat, text, proofs, { quoted: this, ...options }); },
    replyVerification(text, proofs = [], options = {}) { return this.aiVerification(text, proofs, options); },
    aiUnifiedResponse(text, primaryResponseId, surveyCtaHasRendered = false, mediaDetails = [], options = {}) { return this._conn.aiUnifiedResponse(this.chat, text, primaryResponseId, surveyCtaHasRendered, mediaDetails, { quoted: this, ...options }); },
    replyUnifiedResponse(text, primaryResponseId, surveyCtaHasRendered = false, mediaDetails = [], options = {}) { return this.aiUnifiedResponse(text, primaryResponseId, surveyCtaHasRendered, mediaDetails, options); },
    aiAvatar(text, sentiment, behaviorGraph, action, intensity, wordCount, options = {}) { return this._conn.aiAvatar(this.chat, text, sentiment, behaviorGraph, action, intensity, wordCount, { quoted: this, ...options }); },
    replyAvatar(text, sentiment, behaviorGraph, action, intensity, wordCount, options = {}) { return this.aiAvatar(text, sentiment, behaviorGraph, action, intensity, wordCount, options); },
    aiLinkedAccounts(text, accounts = [], acAuthTokens = null, acErrorCode = 0, options = {}) { return this._conn.aiLinkedAccounts(this.chat, text, accounts, acAuthTokens, acErrorCode, { quoted: this, ...options }); },
    replyLinkedAccounts(text, accounts = [], acAuthTokens = null, acErrorCode = 0, options = {}) { return this.aiLinkedAccounts(text, accounts, acAuthTokens, acErrorCode, options); },
    aiMemu(text, faceImages = [], options = {}) { return this._conn.aiMemu(this.chat, text, faceImages, { quoted: this, ...options }); },
    replyMemu(text, faceImages = [], options = {}) { return this.aiMemu(text, faceImages, options); },
    aiPromotion(text, promotionType = 0, buttonTitle = "", options = {}) { return this._conn.aiPromotion(this.chat, text, promotionType, buttonTitle, { quoted: this, ...options }); },
    replyPromotion(text, promotionType = 0, buttonTitle = "", options = {}) { return this.aiPromotion(text, promotionType, buttonTitle, options); },
    aiModeSelection(text, modes = [], options = {}) { return this._conn.aiModeSelection(this.chat, text, modes, { quoted: this, ...options }); },
    replyModeSelection(text, modes = [], options = {}) { return this.aiModeSelection(text, modes, options); },
    aiSession(text, sessionId, sessionSource = 0, options = {}) { return this._conn.aiSession(this.chat, text, sessionId, sessionSource, { quoted: this, ...options }); },
    replySession(text, sessionId, sessionSource = 0, options = {}) { return this.aiSession(text, sessionId, sessionSource, options); },
    aiCapabilities(text, capabilities = [], options = {}) { return this._conn.aiCapabilities(this.chat, text, capabilities, { quoted: this, ...options }); },
    replyCapabilities(text, capabilities = [], options = {}) { return this.aiCapabilities(text, capabilities, options); },
    aiRendering(text, keywords = [], options = {}) { return this._conn.aiRendering(this.chat, text, keywords, { quoted: this, ...options }); },
    replyRendering(text, keywords = [], options = {}) { return this.aiRendering(text, keywords, options); },
    aiMetrics(text, destinationId = "", destinationEntryPoint = 0, threadOrigin = 1, options = {}) { return this._conn.aiMetrics(this.chat, text, destinationId, destinationEntryPoint, threadOrigin, { quoted: this, ...options }); },
    replyMetrics(text, destinationId = "", destinationEntryPoint = 0, threadOrigin = 1, options = {}) { return this.aiMetrics(text, destinationId, destinationEntryPoint, threadOrigin, options); },
    aiConversationContext(text, contextBytes, options = {}) { return this._conn.aiConversationContext(this.chat, text, contextBytes, { quoted: this, ...options }); },
    replyConversationContext(text, contextBytes, options = {}) { return this.aiConversationContext(text, contextBytes, options); },
    aiBotResponseId(text, botResponseId, options = {}) { return this._conn.aiBotResponseId(this.chat, text, botResponseId, { quoted: this, ...options }); },
    replyBotResponseId(text, botResponseId, options = {}) { return this.aiBotResponseId(text, botResponseId, options); },
    aiPersona(text, personaId, invokerJid = "", options = {}) { return this._conn.aiPersona(this.chat, text, personaId, invokerJid, { quoted: this, ...options }); },
    replyPersona(text, personaId, invokerJid = "", options = {}) { return this.aiPersona(text, personaId, invokerJid, options); },
    aiDisclaimer(text, disclaimerText, timezone = "", options = {}) { return this._conn.aiDisclaimer(this.chat, text, disclaimerText, timezone, { quoted: this, ...options }); },
    replyDisclaimer(text, disclaimerText, timezone = "", options = {}) { return this.aiDisclaimer(text, disclaimerText, timezone, options); },
    sendStatusExternalShare(text, share, options = {}) { return this._conn.msg.sendStatusExternalShare(text, share, { quoted: this, ...options }); },
    replyStatusExternalShare(text, share, options = {}) { return this.sendStatusExternalShare(text, share, options); },
    sendStatusAiCreated(text, source = 1, options = {}) { return this._conn.msg.sendStatusAiCreated(text, source, { quoted: this, ...options }); },
    replyStatusAiCreated(text, source = 1, options = {}) { return this.sendStatusAiCreated(text, source, options); },
    sendStatusReshare(text, reshare, options = {}) { return this._conn.msg.sendStatusReshare(text, reshare, { quoted: this, ...options }); },
    replyStatusReshare(text, reshare, options = {}) { return this.sendStatusReshare(text, reshare, options); },
    sendMediaWithAnnotations(mediaType, pathOrBuffer, annotations = [], options = {}) { return this._conn.msg.sendMediaWithAnnotations(this.chat, mediaType, pathOrBuffer, annotations, { quoted: this, ...options }); },
    replyMediaWithAnnotations(mediaType, pathOrBuffer, annotations = [], options = {}) { return this.sendMediaWithAnnotations(mediaType, pathOrBuffer, annotations, options); },
    sendLimitSharing(sharingLimited, trigger = 1, initiatedByMe = true, options = {}) { return this._conn.msg.sendLimitSharing(this.chat, sharingLimited, trigger, initiatedByMe, { quoted: this, ...options }); },
    replyLimitSharing(sharingLimited, trigger = 1, initiatedByMe = true, options = {}) { return this.sendLimitSharing(sharingLimited, trigger, initiatedByMe, options); },
    sendPollV2(poll, options = {}) { return this._conn.msg.sendPollV2(this.chat, poll, { quoted: this, ...options }); },
    replyPollV2(poll, options = {}) { return this.sendPollV2(poll, options); },
    sendPollV3(poll, options = {}) { return this._conn.msg.sendPollV3(this.chat, poll, { quoted: this, ...options }); },
    replyPollV3(poll, options = {}) { return this.sendPollV3(poll, options); },
    setDisappearingMode(durationSecs, options = {}) { return this._conn.msg.setDisappearingMode(this.chat, durationSecs, { quoted: this, ...options }); },
    replyDisappearingMode(durationSecs, options = {}) { return this.setDisappearingMode(durationSecs, options); },
    sendStyledText(text, font = 0, textColor = null, backgroundColor = null, options = {}) { return this._conn.msg.sendStyledText(this.chat, text, font, textColor, backgroundColor, { quoted: this, ...options }); },
    replyStyledText(text, font = 0, textColor = null, backgroundColor = null, options = {}) { return this.sendStyledText(text, font, textColor, backgroundColor, options); },
    setStatusPrivacy(mode, userJids = []) { return this._conn.msg.setStatusPrivacy(mode, userJids); },
    muteStatus(muted = true) { return this._conn.msg.muteStatus(this.chat, muted); },
    setFavorite(isFavorite = true) { return this._conn.msg.setFavorite(this.chat, isFavorite); },
    lockChat(locked = true) { return this._conn.msg.lockChat(this.chat, locked); },
    editChatNote(content, deleted = false) { return this._conn.msg.editChatNote(this.chat, content, deleted); },
    setLocale(locale) { return this._conn.msg.setLocale(locale); },
    setUnarchiveChats(unarchive = true) { return this._conn.msg.setUnarchiveChats(unarchive); },
    setTimeFormat(is24Hour = true) { return this._conn.msg.setTimeFormat(is24Hour); },

    aiTable(title, ...args) {
        let options = { quoted: this };
        if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
            const userOpt = args.pop();
            options = { ...options, ...userOpt };
        }
        return this._conn.aiTable(this.chat, title, ...args, options);
    },
    aiCode(language, code, opt = {}) {
        return this._conn.aiCode(this.chat, language, code, { quoted: this, ...opt });
    },
    aiReels(mainText, ...args) {
        let options = { quoted: this };
        if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
            const userOpt = args.pop();
            options = { ...options, ...userOpt };
        }
        return this._conn.aiReels(this.chat, mainText, ...args, options);
    },
    aiGridImage(...args) {
        let options = { quoted: this };
        if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
            const userOpt = args.pop();
            options = { ...options, ...userOpt };
        }
        return this._conn.aiGridImage(this.chat, ...args, options);
    },
    aiInlineImage(imageUrl, text = "", alignment = 0, tapLink = "", opt = {}) {
        return this._conn.aiInlineImage(this.chat, imageUrl, text, alignment, tapLink, { quoted: this, ...opt });
    },
    aiDynamic(url, isGif = false, loopCount = 0, opt = {}) {
        return this._conn.aiDynamic(this.chat, url, isGif, loopCount, { quoted: this, ...opt });
    },
    aiLatex(text, ...args) {
        let options = { quoted: this };
        if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
            const userOpt = args.pop();
            options = { ...options, ...userOpt };
        }
        return this._conn.aiLatex(this.chat, text, ...args, options);
    },
    aiMap(lat, lng, annotations = [], opt = {}) {
        return this._conn.aiMap(this.chat, lat, lng, annotations, { quoted: this, ...opt });
    },
    aiThinking(description, ...args) {
        let options = { quoted: this };
        if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
            const userOpt = args.pop();
            options = { ...options, ...userOpt };
        }
        return this._conn.aiThinking(this.chat, description, ...args, options);
    },
    aiFeedback(key, positive, text = "", opt = {}) {
        return this._conn.aiFeedback(this.chat, key, positive, text, { quoted: this, ...opt });
    },
    aiModel(text, modelType = 1, modelName = "Llama 3", opt = {}) {
        return this._conn.aiModel(this.chat, text, modelType, modelName, { quoted: this, ...opt });
    },
    aiPrompts(text, ...args) {
        let options = { quoted: this };
        if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
            const userOpt = args.pop();
            options = { ...options, ...userOpt };
        }
        return this._conn.aiPrompts(this.chat, text, ...args, options);
    },
    aiMemory(text, addedFacts = [], removedFacts = [], disclaimer = "", opt = {}) {
        return this._conn.aiMemory(this.chat, text, addedFacts, removedFacts, disclaimer, { quoted: this, ...opt });
    },
    aiQuota(text, remainingQuota, expirationSecs = 86400, opt = {}) {
        return this._conn.aiQuota(this.chat, text, remainingQuota, expirationSecs, { quoted: this, ...opt });
    },
    aiImagineMetadata(text, imagineType = 1, opt = {}) {
        return this._conn.aiImagineMetadata(this.chat, text, imagineType, { quoted: this, ...opt });
    },
    aiProgress(description, steps = [], opt = {}) {
        return this._conn.aiProgress(this.chat, description, steps, { quoted: this, ...opt });
    },
    aiMessageOrigin(text, opt = {}) {
        return this._conn.aiMessageOrigin(this.chat, text, { quoted: this, ...opt });
    },
    aiSources(text, sources = [], opt = {}) {
        return this._conn.aiSources(this.chat, text, sources, { quoted: this, ...opt });
    },
    productCarousel(products, opt = {}) {
        return this._conn.productCarousel(this.chat, products, { quoted: this, ...opt });
    }
};
Object.setPrototypeOf(MessageHelpers, Object.prototype);

exports.patchSocket = (conn) => {
    // --- 👻 PHANTOM PROTOCOL ---
    conn.ghostMode = false;
    const vipList = new Set();
    conn.setVIP = (jid, status = true) => status ? vipList.add(jidNormalizedUser(jid)) : vipList.delete(jidNormalizedUser(jid));
    conn.getDeletedMessage = (jid, id) => deletedMessages.get(`${jid}:${id}`);
    
    const originalReadMessages = conn.readMessages;
    conn.readMessages = async (keys) => {
        let targetKeys = keys;
        if (conn.ghostMode) {
            targetKeys = keys.filter(k => vipList.has(jidNormalizedUser(k.remoteJid)));
            if (targetKeys.length === 0) return;
        }
        return originalReadMessages.call(conn, targetKeys);
    };

    // --- 🎭 PERSONA IDENTITY ---
    conn.setPersona = (type) => {
        const persona = Personas[type.toLowerCase()];
        if (persona) { conn.config.browser = persona; return true; }
        return false;
    };

    const cloneContent = (obj) => {
        if (!obj || typeof obj !== 'object') return obj;
        if (Buffer.isBuffer(obj)) return obj;
        if (obj.constructor && obj.constructor !== Object && obj.constructor !== Array) return obj;
        if (typeof obj.pipe === 'function') return obj;
        const clone = Array.isArray(obj) ? [] : {};
        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                clone[key] = typeof obj[key] === 'object' ? cloneContent(obj[key]) : obj[key];
            }
        }
        return clone;
    };

    const mediaCache = new Map();
    const crypto = require("crypto");
    const originalSendMessage = conn.sendMessage;
    const taskQueue = new TaskQueue(conn.logger);
    
    conn.sendMessage = async (jid, content, options = {}) => {
        return taskQueue.push(jid, async () => {
            const currentContent = cloneContent(content);
            let typingDuration = 0;
            if (options.simulateTyping) {
                typingDuration = typeof options.simulateTyping === 'number' ? options.simulateTyping : 1000;
            } else if (conn.autoTyping && (currentContent?.text || currentContent?.conversation || currentContent?.extendedTextMessage || currentContent?.interactiveMessage)) {
                typingDuration = 1000;
            }

            let recordingDuration = 0;
            if (options.simulateRecording) {
                recordingDuration = typeof options.simulateRecording === 'number' ? options.simulateRecording : 1500;
            } else if (conn.autoRecord && currentContent?.audio) {
                recordingDuration = 1500;
            }

            if (typingDuration > 0) {
                if (typeof conn.sendPresenceUpdate === 'function') await conn.sendPresenceUpdate('composing', jid).catch(() => {});
                await new Promise(r => setTimeout(r, typingDuration));
                if (typeof conn.sendPresenceUpdate === 'function') await conn.sendPresenceUpdate('paused', jid).catch(() => {});
            } else if (recordingDuration > 0) {
                if (typeof conn.sendPresenceUpdate === 'function') await conn.sendPresenceUpdate('recording', jid).catch(() => {});
                await new Promise(r => setTimeout(r, recordingDuration));
                if (typeof conn.sendPresenceUpdate === 'function') await conn.sendPresenceUpdate('paused', jid).catch(() => {});
            }
            if (currentContent?.image && Buffer.isBuffer(currentContent.image) && sharp) {
                try {
                    currentContent.image = await sharp(currentContent.image).jpeg({ quality: 70 }).toBuffer();
                } catch (err) {}
            }
            const mediaType = ["image", "video", "audio", "document", "sticker"].find(t => currentContent && currentContent[t]);
            if (mediaType && (Buffer.isBuffer(currentContent[mediaType]) || currentContent[mediaType]?.url)) {
                const mediaData = Buffer.isBuffer(currentContent[mediaType]) ? currentContent[mediaType] : (currentContent[mediaType]?.url || "");
                const sha256 = crypto.createHash("sha256").update(mediaData).digest("hex");
                if (!mediaCache.has(sha256)) {
                    mediaCache.set(sha256, true);
                    if (mediaCache.size > 1000) mediaCache.delete(mediaCache.keys().next().value);
                }
            }
            return originalSendMessage.call(conn, jid, currentContent, options);
        });
    };

    const axios = require("axios");
    const fs = require("fs");

    const uploadToCatbox = async (buffer, mimeType = "image/jpeg") => {
        let filename = "image.jpg";
        if (mimeType.startsWith("video/")) {
            filename = "video.mp4";
        } else if (mimeType.startsWith("audio/")) {
            filename = "audio.mp3";
        } else if (mimeType === "image/gif") {
            filename = "image.gif";
        } else if (mimeType === "image/png") {
            filename = "image.png";
        } else if (mimeType === "image/webp") {
            filename = "image.webp";
        }
        const boundary = "----WebKitFormBoundary" + Math.random().toString(36).substring(2);
        const header = `--${boundary}\r\nContent-Disposition: form-data; name="reqtype"\r\n\r\nfileupload\r\n--${boundary}\r\nContent-Disposition: form-data; name="fileToUpload"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`;
        const footer = `\r\n--${boundary}--\r\n`;
        const payload = Buffer.concat([
            Buffer.from(header, "utf-8"),
            buffer,
            Buffer.from(footer, "utf-8")
        ]);
        console.log("[DEBUG] Catbox upload started, size:", payload.length);
        const response = await axios.post("https://catbox.moe/user/api.php", payload, {
            headers: {
                "Content-Type": `multipart/form-data; boundary=${boundary}`,
                "Content-Length": payload.length
            },
            timeout: 10000
        });
        console.log("[DEBUG] Catbox upload completed:", response.data);
        return response.data.trim();
    };

    const uploadToUguu = async (buffer, mimeType = "image/jpeg") => {
        let filename = "file.jpg";
        if (mimeType.startsWith("video/")) {
            filename = "file.mp4";
        } else if (mimeType.startsWith("audio/")) {
            filename = "file.mp3";
        } else if (mimeType === "image/gif") {
            filename = "file.gif";
        } else if (mimeType === "image/png") {
            filename = "file.png";
        } else if (mimeType === "image/webp") {
            filename = "file.webp";
        }
        const boundary = "----WebKitFormBoundary" + Math.random().toString(36).substring(2);
        const header = `--${boundary}\r\nContent-Disposition: form-data; name="files[]"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`;
        const footer = `\r\n--${boundary}--\r\n`;
        const payload = Buffer.concat([
            Buffer.from(header, "utf-8"),
            buffer,
            Buffer.from(footer, "utf-8")
        ]);
        console.log("[DEBUG] Uguu upload started, size:", payload.length);
        const response = await axios.post("https://uguu.se/upload", payload, {
            headers: {
                "Content-Type": `multipart/form-data; boundary=${boundary}`,
                "Content-Length": payload.length
            },
            timeout: 10000
        });
        console.log("[DEBUG] Uguu upload completed");
        if (response.data && response.data.success && response.data.files && response.data.files[0]) {
            return response.data.files[0].url.trim();
        }
        throw new Error("Uguu upload failed");
    };

    const uploadToPixeldrain = async (buffer, mimeType = "image/jpeg") => {
        let filename = "file.jpg";
        if (mimeType.startsWith("video/")) {
            filename = "file.mp4";
        } else if (mimeType.startsWith("audio/")) {
            filename = "file.mp3";
        } else if (mimeType === "image/gif") {
            filename = "file.gif";
        } else if (mimeType === "image/png") {
            filename = "file.png";
        } else if (mimeType === "image/webp") {
            filename = "file.webp";
        }
        console.log("[DEBUG] Pixeldrain upload started, size:", buffer.length);
        const response = await axios.put(`https://pixeldrain.com/api/file/${filename}`, buffer, {
            headers: {
                "Content-Type": mimeType
            },
            timeout: 10000
        });
        console.log("[DEBUG] Pixeldrain upload completed:", response.data);
        if (response.data && response.data.success && response.data.id) {
            return `https://pixeldrain.com/api/file/${response.data.id}`;
        }
        throw new Error("Pixeldrain upload failed");
    };

    const uploadAnywhere = async (buffer, mimeType) => {
        let ext = ".jpg";
        let mediaType = "image";
        if (mimeType) {
            if (mimeType.startsWith("video/")) {
                ext = ".mp4";
                mediaType = "video";
            } else if (mimeType.startsWith("audio/")) {
                ext = ".mp3";
                mediaType = "audio";
            } else if (mimeType === "image/gif") {
                ext = ".gif";
            } else if (mimeType === "image/png") {
                ext = ".png";
            } else if (mimeType === "image/webp") {
                ext = ".webp";
            }
        } else {
            const header = buffer.toString('ascii', 0, 16);
            if (header.includes("ftyp") || (buffer.length >= 4 && buffer.readUInt32BE(0) === 0x1A45DFA3)) {
                ext = ".mp4";
                mediaType = "video";
                mimeType = "video/mp4";
            } else if (buffer.length >= 3 && buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
                ext = ".gif";
                mediaType = "image";
                mimeType = "image/gif";
            } else if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
                ext = ".png";
                mediaType = "image";
                mimeType = "image/png";
            } else if (buffer.length >= 4 && buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) {
                ext = ".webp";
                mediaType = "image";
                mimeType = "image/webp";
            } else {
                mimeType = "image/jpeg";
            }
        }
        const tempFilePath = "./temp-upload-" + Date.now() + "-" + Math.random().toString(36).substring(7) + ext;
        try {
            if (typeof conn.waUploadToServer === 'function') {
                const crypto = require('crypto');
                const fileEncSha256 = crypto.createHash('sha256').update(buffer).digest('base64');
                fs.writeFileSync(tempFilePath, buffer);
                console.log("[DEBUG] waUploadToServer started with temp file:", tempFilePath);
                const upload = await conn.waUploadToServer(tempFilePath, { mediaType, fileEncSha256B64: fileEncSha256, newsletter: true, timeoutMs: 10000 });
                console.log("[DEBUG] waUploadToServer completed with result:", upload);
                try {
                    fs.unlinkSync(tempFilePath);
                } catch (err) {}
                if (upload) {
                    if (upload.directPath) return `https://mmg.whatsapp.net${upload.directPath}`;
                    if (upload.mediaUrl || upload.url) return upload.mediaUrl || upload.url;
                }
            } else {
                console.log("[DEBUG] conn.waUploadToServer is not a function!");
            }
        } catch (e) {
            console.log("[DEBUG] waUploadToServer failed:", e.message);
            try {
                if (fs.existsSync(tempFilePath)) {
                    fs.unlinkSync(tempFilePath);
                }
            } catch (err) {}
        }
        console.log("[DEBUG] Falling back to public uploaders...");
        try {
            return await uploadToCatbox(buffer, mimeType);
        } catch (e) {
            console.log("[DEBUG] Catbox fallback failed:", e.message);
            try {
                return await uploadToUguu(buffer, mimeType);
            } catch (e2) {
                console.log("[DEBUG] Uguu fallback failed:", e2.message);
                try {
                    return await uploadToPixeldrain(buffer, mimeType);
                } catch (e3) {
                    console.log("[DEBUG] Pixeldrain fallback failed:", e3.message);
                    throw new Error("All uploaders failed");
                }
            }
        }
    };

    const urlCache = new Map();
    const prepareMediaUrl = async (input, options = {}) => {
        const customUploader = options.uploader;
        if (!input) return "";
        console.log("[DEBUG] prepareMediaUrl started for:", typeof input === 'string' ? input.substring(0, 100) : "Buffer");
        if (typeof input === 'string') {
            if (input.startsWith('http://') || input.startsWith('https://')) {
                if (input.includes('.whatsapp.net') || input.includes('.fbcdn.net') || input.includes('.whatsapp.com')) {
                    console.log("[DEBUG] URL is already a WhatsApp/FB CDN URL, returning directly:", input);
                    return input;
                }
                
                const cacheKey = input + (customUploader ? '-custom' : '');
                if (urlCache.has(cacheKey)) {
                    console.log("[DEBUG] URL found in cache:", urlCache.get(cacheKey));
                    return urlCache.get(cacheKey);
                }

                try {
                    console.log("[DEBUG] Downloading external URL:", input);
                    const response = await axios.get(input, { responseType: 'arraybuffer', timeout: 5000 });
                    if (response.data) {
                        const fileBuffer = Buffer.from(response.data);
                        console.log("[DEBUG] Download completed. Uploading...");
                        const mime = response.headers['content-type'] || "";
                        const result = customUploader ? await customUploader(fileBuffer) : await uploadAnywhere(fileBuffer, mime);
                        if (result && result !== input) {
                            urlCache.set(cacheKey, result);
                        }
                        console.log("[DEBUG] Upload finished, result:", result);
                        return result;
                    }
                } catch (err) {
                    console.log("[DEBUG] Failed to download or upload external URL:", err.message);
                }
                return input;
            }
            try {
                if (fs.existsSync(input)) {
                    console.log("[DEBUG] Local file exists, uploading:", input);
                    const fileBuffer = fs.readFileSync(input);
                    const extname = input.split('.').pop().toLowerCase();
                    let mime = "";
                    if (['mp4', 'mkv', 'avi', 'mov', 'webm'].includes(extname)) {
                        mime = "video/mp4";
                    } else if (['mp3', 'ogg', 'wav', 'm4a'].includes(extname)) {
                        mime = "audio/mp3";
                    } else if (['png'].includes(extname)) {
                        mime = "image/png";
                    } else if (['gif'].includes(extname)) {
                        mime = "image/gif";
                    } else if (['webp'].includes(extname)) {
                        mime = "image/webp";
                    } else if (['jpg', 'jpeg'].includes(extname)) {
                        mime = "image/jpeg";
                    }
                    return customUploader ? await customUploader(fileBuffer) : await uploadAnywhere(fileBuffer, mime);
                }
            } catch (err) {
                console.log("[DEBUG] Failed to upload local file:", err.message);
            }
            return input;
        }
        if (Buffer.isBuffer(input)) {
            try {
                console.log("[DEBUG] Buffer input, uploading...");
                return customUploader ? await customUploader(input) : await uploadAnywhere(input);
            } catch (err) {
                console.log("[DEBUG] Failed to upload Buffer:", err.message);
                return "";
            }
        }
        return input;
    };

    const originalRelayMessage = conn.relayMessage;
    conn.relayMessage = async (jid, content, options = {}) => {
        let richMsg = content?.botForwardedMessage?.message?.richResponseMessage;
        if (richMsg) {
            const mediaPromises = [];

            if (Array.isArray(richMsg.submessages)) {
                for (const sm of richMsg.submessages) {
                    if (sm.gridImageMetadata) {
                        if (sm.gridImageMetadata.gridImageUrl) {
                            mediaPromises.push((async () => sm.gridImageMetadata.gridImageUrl.imagePreviewUrl = await prepareMediaUrl(sm.gridImageMetadata.gridImageUrl.imagePreviewUrl, options))());
                            mediaPromises.push((async () => sm.gridImageMetadata.gridImageUrl.imageHighResUrl = await prepareMediaUrl(sm.gridImageMetadata.gridImageUrl.imageHighResUrl, options))());
                        }
                        if (Array.isArray(sm.gridImageMetadata.imageUrls)) {
                            for (const img of sm.gridImageMetadata.imageUrls) {
                                mediaPromises.push((async () => img.imagePreviewUrl = await prepareMediaUrl(img.imagePreviewUrl, options))());
                                mediaPromises.push((async () => img.imageHighResUrl = await prepareMediaUrl(img.imageHighResUrl, options))());
                            }
                        }
                    }
                    if (sm.imageMetadata?.imageUrl) {
                        mediaPromises.push((async () => sm.imageMetadata.imageUrl.imagePreviewUrl = await prepareMediaUrl(sm.imageMetadata.imageUrl.imagePreviewUrl, options))());
                        mediaPromises.push((async () => sm.imageMetadata.imageUrl.imageHighResUrl = await prepareMediaUrl(sm.imageMetadata.imageUrl.imageHighResUrl, options))());
                    }
                    if (sm.dynamicMetadata?.url) {
                        mediaPromises.push((async () => sm.dynamicMetadata.url = await prepareMediaUrl(sm.dynamicMetadata.url, options))());
                    }
                    if (sm.contentItemsMetadata?.itemsMetadata) {
                        for (const item of sm.contentItemsMetadata.itemsMetadata) {
                            if (item.reelItem) {
                                mediaPromises.push((async () => item.reelItem.thumbnailUrl = await prepareMediaUrl(item.reelItem.thumbnailUrl, options))());
                                mediaPromises.push((async () => item.reelItem.profileIconUrl = await prepareMediaUrl(item.reelItem.profileIconUrl, options))());
                            }
                        }
                    }
                }
            }

            let parsedUnifiedData = null;
            if (richMsg.unifiedResponse?.data) {
                try {
                    let data = richMsg.unifiedResponse.data;
                    parsedUnifiedData = typeof data === 'string' ? JSON.parse(data) : data;
                    if (parsedUnifiedData && Array.isArray(parsedUnifiedData.sections)) {
                        for (const sec of parsedUnifiedData.sections) {
                            const vm = sec.view_model;
                            if (!vm) continue;
                            if (vm.primitive) {
                                const prim = vm.primitive;
                                if (prim.media?.url) {
                                    mediaPromises.push((async () => prim.media.url = await prepareMediaUrl(prim.media.url, options))());
                                }
                                if (prim.url) {
                                    mediaPromises.push((async () => prim.url = await prepareMediaUrl(prim.url, options))());
                                }
                                if (prim.thumbnail_url) {
                                    mediaPromises.push((async () => prim.thumbnail_url = await prepareMediaUrl(prim.thumbnail_url, options))());
                                }
                            }
                            if (Array.isArray(vm.primitives)) {
                                for (const prim of vm.primitives) {
                                    if (prim.thumbnail_url) {
                                        mediaPromises.push((async () => prim.thumbnail_url = await prepareMediaUrl(prim.thumbnail_url, options))());
                                    }
                                    if (prim.avatar_url) {
                                        mediaPromises.push((async () => prim.avatar_url = await prepareMediaUrl(prim.avatar_url, options))());
                                    }
                                    if (prim.reels_url) {
                                        mediaPromises.push((async () => prim.reels_url = await prepareMediaUrl(prim.reels_url, options))());
                                    }
                                }
                            }
                        }
                    }
                } catch (err) {
                    conn.logger.error({ err }, "Error parsing unifiedResponse.data in relayMessage");
                }
            }

            await Promise.all(mediaPromises);

            if (parsedUnifiedData) {
                if (typeof richMsg.unifiedResponse.data === 'string') {
                    richMsg.unifiedResponse.data = JSON.stringify(parsedUnifiedData);
                } else {
                    richMsg.unifiedResponse.data = parsedUnifiedData;
                }
            }
        }
        return originalRelayMessage.call(conn, jid, content, options);
    };

    // --- ⚡ TURBO-LOADER: Plugin Optimizer ---
    conn.prefetchPlugins = async (dirPath) => {
        const fs = require("fs");
        const path = require("path");
        if (!fs.existsSync(dirPath)) return { error: "Directory not found" };
        const files = fs.readdirSync(dirPath).filter(f => f.endsWith(".js") || f.endsWith(".cjs") || f.endsWith(".mjs"));
        const startTime = Date.now();
        for (const file of files) {
            try {
                const fullPath = path.resolve(dirPath, file);
                require(fullPath); // Pre-warm the cache
            } catch (err) {}
        }
        const duration = Date.now() - startTime;
        conn.logger.info({ duration, count: files.length }, "Turbo-Loader: Plugins pre-warmed");
        return { duration, count: files.length };
    };

    // --- 🚀 ADVANCED UI HELPERS (conn.msg) ---
    conn.msg = {
        buttons: (jid, text, footer, buttons, options = {}) => conn.sendMessage(jid, { text, footer, buttons, ...options }),
        list: async (jid, title, text, footer, buttonText, sections, options = {}) => {
            const { prepareWAMessageMedia } = require("./messages");
            const mappedSections = (sections || []).map(sec => ({
                title: sec.title || "",
                highlight_label: sec.highlight_label,
                rows: (sec.rows || []).map(row => ({
                    header: row.header || "",
                    title: row.title || "",
                    id: row.id || row.rowId || "",
                    description: row.description || ""
                }))
            }));

            let header = undefined;
            if (options.image) {
                const mediaContent = typeof options.image === 'string' ? { url: options.image } : options.image;
                const media = await prepareWAMessageMedia({ image: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                if (media?.imageMessage) {
                    header = {
                        hasMediaAttachment: true,
                        imageMessage: media.imageMessage
                    };
                }
            } else if (options.video) {
                const mediaContent = typeof options.video === 'string' ? { url: options.video } : options.video;
                const media = await prepareWAMessageMedia({ video: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                if (media?.videoMessage) {
                    header = {
                        hasMediaAttachment: true,
                        videoMessage: media.videoMessage
                    };
                }
            } else if (options.document) {
                const mediaContent = typeof options.document === 'string' ? { url: options.document } : options.document;
                const media = await prepareWAMessageMedia({ document: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                if (media?.documentMessage) {
                    header = {
                        hasMediaAttachment: true,
                        documentMessage: media.documentMessage
                    };
                }
            } else if (options.location) {
                header = {
                    hasMediaAttachment: true,
                    locationMessage: {
                        degreesLatitude: options.location.latitude || options.location.degreesLatitude || 0,
                        degreesLongitude: options.location.longitude || options.location.degreesLongitude || 0,
                        name: options.location.name || "",
                        address: options.location.address || ""
                    }
                };
            } else if (title) {
                header = {
                    title: title,
                    hasMediaAttachment: false
                };
            }

            return conn.sendMessage(jid, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: {
                            body: { text: text || "" },
                            footer: { text: footer || "" },
                            header: header,
                            nativeFlowMessage: {
                                buttons: [
                                    {
                                        name: "single_select",
                                        buttonParamsJson: JSON.stringify({
                                            title: buttonText || "",
                                            sections: mappedSections
                                        })
                                    }
                                ]
                            }
                        }
                    }
                }
            }, options);
        },
        poll: (jid, name, values, selectableCount = 1, options = {}) => conn.sendMessage(jid, { poll: { name, values, selectableCount }, ...options }),
        carousel: async (jid, cardsList, options = {}) => {
            const preparedCards = await Promise.all((cardsList || []).map(async (card) => {
                if (card.body && !card.buttons && !card.image && !card.video && (card.nativeFlowMessage || card.shopStorefrontMessage)) {
                    return card;
                }

                let header = undefined;
                if (card.image) {
                    const { prepareWAMessageMedia } = require("./messages");
                    const mediaContent = typeof card.image === 'string' ? { url: card.image } : card.image;
                    const media = await prepareWAMessageMedia({ image: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                    if (media?.imageMessage) {
                        header = {
                            hasMediaAttachment: true,
                            imageMessage: media.imageMessage
                        };
                    }
                } else if (card.video) {
                    const { prepareWAMessageMedia } = require("./messages");
                    const mediaContent = typeof card.video === 'string' ? { url: card.video } : card.video;
                    const media = await prepareWAMessageMedia({ video: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                    if (media?.videoMessage) {
                        header = {
                            hasMediaAttachment: true,
                            videoMessage: media.videoMessage
                        };
                    }
                } else if (card.title) {
                    header = {
                        title: card.title,
                        hasMediaAttachment: false
                    };
                }

                const buttons = (card.buttons || []).map(btn => {
                    if (btn.type === 'url') {
                        return {
                            name: "cta_url",
                            buttonParamsJson: JSON.stringify({
                                display_text: btn.text || "",
                                url: btn.url || "",
                                merchant_url: btn.url || ""
                            })
                        };
                    } else if (btn.type === 'call') {
                        return {
                            name: "cta_call",
                            buttonParamsJson: JSON.stringify({
                                display_text: btn.text || "",
                                phone_number: btn.phoneNumber || btn.phone || ""
                            })
                        };
                    } else if (btn.type === 'location') {
                        return {
                            name: "send_location",
                            buttonParamsJson: "{}"
                        };
                    } else {
                        return {
                            name: "quick_reply",
                            buttonParamsJson: JSON.stringify({
                                display_text: btn.text || "",
                                id: btn.id || btn.value || ""
                            })
                        };
                    }
                });

                return {
                    body: { text: card.body || card.text || "" },
                    footer: card.footer ? { text: card.footer } : undefined,
                    header: header,
                    nativeFlowMessage: {
                        buttons: buttons,
                        messageVersion: 1
                    }
                };
            }));

            return conn.sendMessage(jid, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: {
                            body: { text: options.text || "" },
                            footer: options.footer ? { text: options.footer } : undefined,
                            carouselMessage: {
                                cards: preparedCards,
                                messageVersion: 1
                            }
                        }
                    }
                }
            }, options);
        },
        nativeTable: (jid, title, rows, options = {}) => conn.sendMessage(jid, {
            viewOnceMessage: {
                message: {
                    interactiveMessage: {
                        body: { text: title },
                        nativeFlowMessage: {
                            buttons: [{
                                name: "table",
                                buttonParamsJson: JSON.stringify({ title, rows })
                            }],
                            messageVersion: 1
                        }
                    }
                }
            }
        }, options),
        interactiveButtons: async (jid, title, text, footer, buttonsList, options = {}) => {
            const { prepareWAMessageMedia } = require("./messages");
            const nativeFlowButtons = (buttonsList || []).map(btn => {
                if (btn.type === 'url') {
                    return {
                        name: "cta_url",
                        buttonParamsJson: JSON.stringify({
                            display_text: btn.text || "",
                            url: btn.url || "",
                            merchant_url: btn.url || ""
                        })
                    };
                } else if (btn.type === 'call') {
                    return {
                        name: "cta_call",
                        buttonParamsJson: JSON.stringify({
                            display_text: btn.text || "",
                            phone_number: btn.phoneNumber || btn.phone || ""
                        })
                    };
                } else if (btn.type === 'location') {
                    return {
                        name: "send_location",
                        buttonParamsJson: "{}"
                    };
                } else {
                    return {
                        name: "quick_reply",
                        buttonParamsJson: JSON.stringify({
                            display_text: btn.text || "",
                            id: btn.id || btn.value || ""
                        })
                    };
                }
            });

            let header = undefined;
            if (options.image) {
                const mediaContent = typeof options.image === 'string' ? { url: options.image } : options.image;
                const media = await prepareWAMessageMedia({ image: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                if (media?.imageMessage) {
                    header = {
                        hasMediaAttachment: true,
                        imageMessage: media.imageMessage
                    };
                }
            } else if (options.video) {
                const mediaContent = typeof options.video === 'string' ? { url: options.video } : options.video;
                const media = await prepareWAMessageMedia({ video: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                if (media?.videoMessage) {
                    header = {
                        hasMediaAttachment: true,
                        videoMessage: media.videoMessage
                    };
                }
            } else if (options.document) {
                const mediaContent = typeof options.document === 'string' ? { url: options.document } : options.document;
                const media = await prepareWAMessageMedia({ document: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                if (media?.documentMessage) {
                    header = {
                        hasMediaAttachment: true,
                        documentMessage: media.documentMessage
                    };
                }
            } else if (options.location) {
                header = {
                    hasMediaAttachment: true,
                    locationMessage: {
                        degreesLatitude: options.location.latitude || options.location.degreesLatitude || 0,
                        degreesLongitude: options.location.longitude || options.location.degreesLongitude || 0,
                        name: options.location.name || "",
                        address: options.location.address || ""
                    }
                };
            } else if (title) {
                header = {
                    title: title,
                    hasMediaAttachment: false
                };
            }

            return conn.sendMessage(jid, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: {
                            body: { text: text || "" },
                            footer: { text: footer || "" },
                            header: header,
                            nativeFlowMessage: {
                                buttons: nativeFlowButtons,
                                messageVersion: 1
                            }
                        }
                    }
                }
            }, options);
        },
        sendBotInvoke: (jid, text, options = {}) => {
            return conn.sendMessage(jid, {
                botInvokeMessage: {
                    message: {
                        conversation: text || ""
                    }
                }
            }, options);
        },
        sendBotTask: (jid, text, options = {}) => {
            return conn.sendMessage(jid, {
                botTaskMessage: {
                    message: {
                        conversation: text || ""
                    }
                }
            }, options);
        },
        sendChannelForward: (jid, content, channelJid, channelName, serverMessageId = 1, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const mtype = Object.keys(baseMessage)[0];
            if (baseMessage[mtype]) {
                baseMessage[mtype].contextInfo = baseMessage[mtype].contextInfo || {};
                baseMessage[mtype].contextInfo.forwardingScore = 1;
                baseMessage[mtype].contextInfo.isForwarded = true;
                baseMessage[mtype].contextInfo.forwardedNewsletterMessageInfo = {
                    newsletterJid: channelJid,
                    newsletterName: channelName,
                    serverMessageId: Number(serverMessageId)
                };
            }
            return conn.sendMessage(jid, baseMessage, options);
        },
        sendBotForwardedMessage: (jid, content, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            return conn.sendMessage(jid, {
                botForwardedMessage: {
                    message: baseMessage
                }
            }, options);
        },
        sendEventCoverImage: async (jid, eventMessageKey, imagePathOrBuffer, options = {}) => {
            const { prepareWAMessageMedia } = require("./messages");
            const media = await prepareWAMessageMedia({ image: imagePathOrBuffer }, { upload: conn.waUploadToServer }).catch(() => null);
            if (!media?.imageMessage) throw new Error("Failed to prepare event cover image");
            
            return conn.sendMessage(jid, {
                eventCoverImage: {
                    message: {
                        imageMessage: media.imageMessage
                    }
                }
            }, {
                ...options,
                quoted: { key: eventMessageKey }
            });
        },
        sendGroupMentionedMessage: (jid, groupJid, text = "", options = {}) => {
            return conn.sendMessage(jid, {
                groupMentionedMessage: {
                    message: {
                        extendedTextMessage: {
                            text: text || "Grup disebutkan.",
                            contextInfo: {
                                mentionedJid: [groupJid]
                            }
                        }
                    }
                }
            }, options);
        },
        likeStatus: (statusKey, emoji = "❤️") => {
            return conn.sendMessage("status@broadcast", {
                reaction: {
                    key: statusKey,
                    text: emoji
                }
            });
        },
        sendShopMessage: (jid, shopId, surface = 3, title = "", text = "", footer = "", options = {}) => {
            let header = undefined;
            if (title) {
                header = {
                    title: title,
                    hasMediaAttachment: false
                };
            }
            return conn.sendMessage(jid, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: {
                            body: { text: text || "" },
                            footer: { text: footer || "" },
                            header: header,
                            shopStorefrontMessage: {
                                id: shopId,
                                surface: typeof surface === 'string' ? (surface === 'FB' ? 1 : surface === 'IG' ? 2 : 3) : surface,
                                messageVersion: 1
                            }
                        }
                    }
                }
            }, options);
        },
        sendCollectionMessage: (jid, bizJid, collectionId, title = "", text = "", footer = "", options = {}) => {
            let header = undefined;
            if (title) {
                header = {
                    title: title,
                    hasMediaAttachment: false
                };
            }
            return conn.sendMessage(jid, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: {
                            body: { text: text || "" },
                            footer: { text: footer || "" },
                            header: header,
                            collectionMessage: {
                                bizJid: bizJid || conn.user.id || "",
                                id: collectionId,
                                messageVersion: 1
                            }
                        }
                    }
                }
            }, options);
        },
        
        // --- 🤖 META AI RICH ENGINE ---
        aiRichMessage: async (jid, submessagesInput, options = {}) => {
            const submessages = cloneContent(submessagesInput);
            const randomId = () => crypto.randomBytes(8).toString('hex');

            const mediaPromises = [];

            for (const sm of submessages) {
                if (sm.gridImageMetadata) {
                    if (sm.gridImageMetadata.gridImageUrl) {
                        mediaPromises.push((async () => sm.gridImageMetadata.gridImageUrl.imagePreviewUrl = await prepareMediaUrl(sm.gridImageMetadata.gridImageUrl.imagePreviewUrl, options))());
                        mediaPromises.push((async () => sm.gridImageMetadata.gridImageUrl.imageHighResUrl = await prepareMediaUrl(sm.gridImageMetadata.gridImageUrl.imageHighResUrl, options))());
                    }
                    if (Array.isArray(sm.gridImageMetadata.imageUrls)) {
                        for (const img of sm.gridImageMetadata.imageUrls) {
                            mediaPromises.push((async () => img.imagePreviewUrl = await prepareMediaUrl(img.imagePreviewUrl, options))());
                            mediaPromises.push((async () => img.imageHighResUrl = await prepareMediaUrl(img.imageHighResUrl, options))());
                        }
                    }
                }
                if (sm.imageMetadata?.imageUrl) {
                    mediaPromises.push((async () => sm.imageMetadata.imageUrl.imagePreviewUrl = await prepareMediaUrl(sm.imageMetadata.imageUrl.imagePreviewUrl, options))());
                    mediaPromises.push((async () => sm.imageMetadata.imageUrl.imageHighResUrl = await prepareMediaUrl(sm.imageMetadata.imageUrl.imageHighResUrl, options))());
                }
                if (sm.dynamicMetadata?.url) {
                    mediaPromises.push((async () => sm.dynamicMetadata.url = await prepareMediaUrl(sm.dynamicMetadata.url, options))());
                }
                if (sm.contentItemsMetadata?.itemsMetadata) {
                    for (const item of sm.contentItemsMetadata.itemsMetadata) {
                        if (item.reelItem) {
                            mediaPromises.push((async () => item.reelItem.thumbnailUrl = await prepareMediaUrl(item.reelItem.thumbnailUrl, options))());
                            mediaPromises.push((async () => item.reelItem.profileIconUrl = await prepareMediaUrl(item.reelItem.profileIconUrl, options))());
                        }
                    }
                }
            }

            await Promise.all(mediaPromises);

            const sections = [];
            for (const sm of submessages) {
                let primitive = {};
                switch(sm.messageType) {
                    case 1:
                        sm.gridImageMetadata.imageUrls.forEach(img => {
                            const url = img.imageHighResUrl || img.imagePreviewUrl;
                            const isVideo = img.mimeType?.startsWith('video/') || (typeof url === 'string' && url.split('?')[0].match(/\.(mp4|mkv|avi|mov|webm)$/i));
                            sections.push({ view_model: { primitive: { media: { url: url, mime_type: isVideo ? 'video/mp4' : 'image/jpeg' }, imagine_type: 3, status: { status: 'READY' }, __typename: "GenAIImaginePrimitive" }, __typename: "GenAISingleLayoutViewModel" } });
                        });
                        continue;
                    case 2: primitive = { text: sm.messageText, __typename: "GenAIMarkdownTextUXPrimitive" }; break;
                    case 3:
                        const inlineUrl = sm.imageMetadata.imageUrl.imagePreviewUrl;
                        const isVideoInline = sm.imageMetadata.mimeType?.startsWith('video/') || (typeof inlineUrl === 'string' && inlineUrl.split('?')[0].match(/\.(mp4|mkv|avi|mov|webm)$/i));
                        primitive = { media: { url: inlineUrl, mime_type: isVideoInline ? 'video/mp4' : 'image/jpeg' }, caption: sm.imageMetadata.imageText, imagine_type: 3, status: { status: 'READY' }, __typename: "GenAIImaginePrimitive" };
                        break;
                    case 4:
                        primitive = {
                            title: sm.tableMetadata.title,
                            rows: sm.tableMetadata.rows.map(r => ({
                                cells: r.items.map(cell => ({ text: String(cell) })),
                                style: r.isHeading ? "BOLD" : "NORMAL"
                            })),
                            __typename: "GenAITableUXPrimitive"
                        };
                        break;
                    case 5:
                        primitive = {
                            language: sm.codeMetadata.codeLanguage,
                            code: sm.codeMetadata.codeBlocks.map(b => b.codeContent).join(""),
                            __typename: "GenAICodeUXPrimitive"
                        };
                        break;
                    case 6: primitive = { url: sm.dynamicMetadata.url, thumbnail_url: sm.dynamicMetadata.url, type: sm.dynamicMetadata.type === 2 ? "GIF" : "IMAGE", __typename: "GenAIDynamicUXPrimitive" }; break;
                    case 7:
                        primitive = {
                            payload: {
                                center: {
                                    latitude: sm.mapMetadata.centerLatitude,
                                    longitude: sm.mapMetadata.centerLongitude
                                },
                                latitude_delta: sm.mapMetadata.latitudeDelta || 0.0122,
                                longitude_delta: sm.mapMetadata.longitudeDelta || 0.0122,
                                zoom: 15,
                                markers: sm.mapMetadata.annotations.map(a => ({
                                    latitude: a.latitude,
                                    longitude: a.longitude,
                                    title: a.title,
                                    description: a.body
                                }))
                            },
                            __typename: "GenAIMapUXPrimitive"
                        };
                        break;
                    case 8:
                        primitive = {
                            text: sm.latexMetadata.text || "",
                            formulas: sm.latexMetadata.expressions.map(e => e.latexExpression),
                            __typename: "GenAILatexUXPrimitive"
                        };
                        break;
                    case 9:
                        sections.push({
                            view_model: {
                                primitives: (sm.contentItemsMetadata?.itemsMetadata || []).map(item => ({
                                    reels_url: item?.reelItem?.videoUrl || "",
                                    thumbnail_url: item?.reelItem?.thumbnailUrl || "",
                                    creator: item?.reelItem?.title || "",
                                    avatar_url: item?.reelItem?.profileIconUrl || "",
                                    reels_title: item?.reelItem?.description || "Deskripsi video...",
                                    likes_count: 0,
                                    shares_count: 0,
                                    view_count: 0,
                                    reel_source: "IG",
                                    is_verified: false,
                                    __typename: "GenAIReelPrimitive"
                                })),
                                __typename: "GenAIHScrollLayoutViewModel"
                            }
                        });
                        continue;
                    default:
                        continue;
                }
                sections.push({ view_model: { primitive, __typename: "GenAISingleLayoutViewModel" } });
            }

            if (options.botMetadata?.progressIndicatorMetadata) { sections.unshift({ view_model: { primitive: { status: "GENERATING", display_text: options.botMetadata.progressIndicatorMetadata.progressDescription, __typename: "GenAIProgressPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }); }

            const unifiedResponseData = { response_id: generateMessageID(), sections };

            const content = {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, botMetadata: { pluginMetadata: {}, richResponseSourcesMetadata: options.sources ? { sources: options.sources } : undefined, ...options.botMetadata } },
                extendedTextMessage: {
                    text: options.fallbackText || "Sent via Meta AI",
                    contextInfo: {
                        forwardingScore: 1,
                        isForwarded: true,
                        forwardedAiBotMessageInfo: { botJid: options.botJid || "867051314767696@bot" },
                        forwardOrigin: 4,
                        ...(options.quoted ? { stanzaId: options.quoted.key.id, participant: options.quoted.key.participant || options.quoted.key.remoteJid, quotedMessage: options.quoted.message } : {}),
                        ...(options.contextInfo || {})
                    }
                },
                botForwardedMessage: {
                    message: {
                        richResponseMessage: {
                            messageType: 1,
                            submessages,
                            unifiedResponse: { data: JSON.stringify(unifiedResponseData) },
                            contextInfo: {
                                forwardingScore: 1,
                                isForwarded: true,
                                forwardedAiBotMessageInfo: { botJid: options.botJid || "867051314767696@bot" },
                                forwardOrigin: 4,
                                ...(options.quoted ? { stanzaId: options.quoted.key.id, participant: options.quoted.key.participant || options.quoted.key.remoteJid, quotedMessage: options.quoted.message } : {}),
                                ...(options.contextInfo || {})
                            }
                        }
                    }
                }
            };

            await conn.relayMessage(jid, content, { messageId: options.messageId || generateMessageID(), ...options });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "AI_MSG" }, message: content };
        },

        aiTable: (jid, title, ...args) => {
            let options = {};
            if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
                options = args.pop();
            }
            
            let realTitle = "Table";
            let rows = [];
            
            if (Array.isArray(title)) {
                if (args.length > 0) {
                    rows = [title, ...args];
                } else {
                    rows = [title];
                }
            } else {
                realTitle = title || "Table";
                if (args.length === 1 && Array.isArray(args[0]) && Array.isArray(args[0][0])) {
                    rows = args[0];
                } else if (args.length === 1 && Array.isArray(args[0])) {
                    rows = args[0];
                } else {
                    rows = args;
                }
            }

            const formattedRows = rows.map((r, idx) => {
                const items = Array.isArray(r) ? r : (r.cells || r.items || [r]);
                const isHeading = r.isHeading !== undefined ? r.isHeading : (idx === 0);
                return { items, isHeading };
            });
            
            let maxLens = [];
            formattedRows.forEach(row => {
                row.items.forEach((item, idx) => {
                    maxLens[idx] = Math.max(maxLens[idx] || 0, String(item).length);
                });
            });
            
            let tableText = `*${realTitle}*\n\`\`\`\n`;
            formattedRows.forEach((row, rowIdx) => {
                let rowCells = row.items.map((item, idx) => String(item).padEnd(maxLens[idx]));
                tableText += `| ${rowCells.join(" | ")} |\n`;
                if (row.isHeading || rowIdx === 0) {
                    let separators = maxLens.map(len => "-".repeat(len));
                    tableText += `| ${separators.join(" | ")} |\n`;
                }
            });
            tableText += `\`\`\``;

            return conn.msg.aiRichMessage(jid, [
                { messageType: 2, messageText: `*${realTitle}*` },
                { messageType: 4, tableMetadata: { title: realTitle, rows: formattedRows.map(r => ({ items: r.items, isHeading: r.isHeading })) } }
            ], { ...options, fallbackText: tableText.trim() });
        },
        aiCode: (jid, language, code, options = {}) => {
            if (code === undefined || (code && typeof code === 'object' && !Buffer.isBuffer(code) && Object.keys(options).length === 0)) {
                const actualOptions = (code && typeof code === 'object') ? code : options;
                code = language;
                language = "javascript";
                options = actualOptions;
            }
            const fallbackText = `\`\`\`\n${code}\n\`\`\``;
            return conn.msg.aiRichMessage(jid, [
                { messageType: 2, messageText: `*Code (${language}):*` },
                { messageType: 5, codeMetadata: { codeLanguage: language, codeBlocks: [{ highlightType: 0, codeContent: code }] } }
            ], { ...options, fallbackText });
        },
        aiGridImage: (jid, ...args) => {
            let options = {};
            if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
                options = args.pop();
            }
            let imageUrls = [];
            let gridImageUrl = null;
            if (args.length === 1 && Array.isArray(args[0])) {
                imageUrls = args[0];
            } else if (args.length === 2 && Array.isArray(args[0])) {
                imageUrls = args[0];
                gridImageUrl = args[1];
            } else {
                imageUrls = args.filter(x => typeof x === 'string');
            }
            const gridUrlObj = typeof gridImageUrl === 'string' ? { imagePreviewUrl: gridImageUrl, imageHighResUrl: gridImageUrl } : (gridImageUrl || { imagePreviewUrl: imageUrls[0], imageHighResUrl: imageUrls[0] });
            const formattedUrls = imageUrls.map(img => typeof img === 'string' ? { imagePreviewUrl: img, imageHighResUrl: img } : img);
            const fallbackText = `🖼️ *Grid Images:*\n` + formattedUrls.map((img, idx) => `- Image #${idx + 1}: ${img.imageHighResUrl || img.imagePreviewUrl}`).join("\n");
            return conn.msg.aiRichMessage(jid, [{
                messageType: 1,
                gridImageMetadata: {
                    gridImageUrl: gridUrlObj,
                    imageUrls: formattedUrls
                }
            }], { ...options, fallbackText });
        },
        aiInlineImage: (jid, imageUrl, text = "", alignment = 0, tapLink = "", options = {}) => {
            const imgUrlObj = typeof imageUrl === 'string' ? { imagePreviewUrl: imageUrl, imageHighResUrl: imageUrl } : (imageUrl || {});
            const fallbackText = `🖼️ *Image:*\n${text ? `${text}\n` : ""}Link: ${imgUrlObj.imageHighResUrl || imgUrlObj.imagePreviewUrl || ""}`;
            return conn.msg.aiRichMessage(jid, [{
                messageType: 3,
                imageMetadata: {
                    imageUrl: imgUrlObj,
                    imageText: text,
                    alignment: alignment,
                    tapLinkUrl: tapLink
                }
            }], { ...options, fallbackText });
        },
        aiDynamic: (jid, url, isGif = false, loopCount = 0, options = {}) => {
            const fallbackText = `🖼️ *Dynamic Media (${isGif ? "GIF" : "IMAGE"}):*\nLink: ${url}`;
            return conn.msg.aiRichMessage(jid, [{ messageType: 6, dynamicMetadata: { type: isGif ? 2 : 1, url: url, loopCount: loopCount, version: 1 } }], { ...options, fallbackText });
        },
        aiLatex: (jid, text, ...args) => {
            let options = {};
            if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
                options = args.pop();
            }
            let expressions = [];
            if (args.length === 1 && Array.isArray(args[0])) {
                expressions = args[0];
            } else {
                expressions = args;
            }
            const submessages = [];
            const headerText = text || "*Latex Formula:*";
            submessages.push({ messageType: 2, messageText: headerText });
            submessages.push({
                messageType: 8,
                latexMetadata: {
                    expressions: expressions.map(e => ({
                        latexExpression: typeof e === 'string' ? e : e.formula,
                        url: e.url || ""
                    }))
                }
            });
            const fallbackText = `${headerText}\n\n*Formulas:*\n` + expressions.map(e => {
                const expr = typeof e === 'string' ? e : e.formula || "";
                return `$$ ${expr} $$`;
            }).join("\n");
            return conn.msg.aiRichMessage(jid, submessages, { ...options, fallbackText });
        },
        aiMap: (jid, lat, lng, annotations = [], options = {}) => {
            const mappedAnnotations = annotations.map((a, idx) => ({
                annotationNumber: a.annotationNumber || (idx + 1),
                latitude: a.latitude || lat,
                longitude: a.longitude || lng,
                title: a.title || "",
                body: a.body || ""
            }));
            const headerText = annotations[0] ? `*${annotations[0].title || "Map Location"}*` : "*Map Location*";
            const fallbackText = annotations[0] ? `*${annotations[0].title}*\n${annotations[0].body}\nhttps://maps.google.com/?q=${lat},${lng}` : `https://maps.google.com/?q=${lat},${lng}`;
            return conn.msg.aiRichMessage(jid, [
                { messageType: 2, messageText: headerText },
                {
                    messageType: 7,
                    mapMetadata: {
                        centerLatitude: lat,
                        centerLongitude: lng,
                        latitudeDelta: options.latitudeDelta || 0.0122,
                        longitudeDelta: options.longitudeDelta || 0.0122,
                        annotations: mappedAnnotations
                    }
                }
            ], { ...options, fallbackText });
        },
        aiThinking: async (jid, description, ...args) => {
            let options = {};
            if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
                options = args.pop();
            }
            let steps = [];
            let realDescription = description;
            if (Array.isArray(description)) {
                steps = description;
                realDescription = "Thinking...";
            } else if (args.length === 1 && Array.isArray(args[0])) {
                steps = args[0];
            } else {
                steps = args;
            }
            const mappedSteps = steps.map((s, idx) => {
                if (typeof s === 'string') {
                    const status = idx === steps.length - 1 ? 2 : 3;
                    return { statusTitle: s, statusBody: "", status };
                }
                return {
                    statusTitle: s.title || s.statusTitle || "",
                    statusBody: s.body || s.statusBody || "",
                    status: s.status || 2
                };
            });
            const fallbackText = `🧠 *[ THINKING ]*\n_${realDescription}_\n\n` + mappedSteps.map(s => {
                const icon = s.status === 1 ? "✅" : s.status === 2 ? "⏳" : "❌";
                return `${icon} *${s.statusTitle}*${s.statusBody ? `\n   ${s.statusBody}` : ""}`;
            }).join("\n");
            return conn.msg.aiRichMessage(jid, [{ messageType: 2, messageText: realDescription }], { ...options, fallbackText, botMetadata: { progressIndicatorMetadata: { progressDescription: realDescription, stepsMetadata: mappedSteps } } });
        },
        aiModel: async (jid, text, modelType = 1, modelName = "Llama 3", options = {}) => {
            const fallbackText = `🤖 *[ MODEL: ${modelName} ]*\n${text}`;
            return conn.msg.aiRichMessage(jid, [{ messageType: 2, messageText: text }], { ...options, fallbackText, botMetadata: { modelMetadata: { modelType: modelType, modelNameOverride: modelName } } });
        },
        aiPrompts: async (jid, text, ...args) => {
            let options = {};
            if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
                options = args.pop();
            }
            let prompts = [];
            if (args.length === 1 && Array.isArray(args[0])) {
                prompts = args[0];
            } else {
                prompts = args;
            }
            const suggestions = prompts.map(p => ({ prompt: typeof p === 'string' ? p : p.prompt, promptId: p.promptId || "prompt_" + Date.now() + Math.floor(Math.random() * 1000) }));
            const fallbackText = `${text}\n\n*Suggestions:*\n` + suggestions.map((s, idx) => `${idx + 1}. ${s.prompt}`).join("\n");
            return conn.msg.aiRichMessage(jid, [{ messageType: 2, messageText: text }], { ...options, fallbackText, botMetadata: { suggestedPromptMetadata: { suggestedPrompts: suggestions.map(s => s.prompt), promptSuggestions: { suggestions: suggestions } } } });
        },
        aiReels: (jid, mainText, ...args) => {
            let options = {};
            if (args.length > 0 && typeof args[args.length - 1] === 'object' && !Array.isArray(args[args.length - 1])) {
                options = args.pop();
            }
            let reels = [];
            if (args.length === 1 && Array.isArray(args[0])) {
                reels = args[0];
            } else {
                reels = args;
            }
            const defaultThumb = "https://files.catbox.moe/gw41eq.png";
            const reelItems = reels.map(item => {
                const videoUrl = typeof item === 'string' ? item : item.videoUrl;
                const title = item.title || "Video Reels";
                const description = item.description || "";
                const thumbnailUrl = item.thumbnailUrl || defaultThumb;
                const profileIconUrl = item.profileIconUrl || defaultThumb;
                return {
                    reelItem: { title, profileIconUrl, thumbnailUrl, videoUrl, description }
                };
            });
            const sources = reels.map((item, idx) => {
                const videoUrl = typeof item === 'string' ? item : item.videoUrl;
                return {
                    provider: "UNKNOWN",
                    thumbnailCDNURL: "",
                    sourceProviderURL: videoUrl,
                    sourceQuery: "",
                    faviconCDNURL: "",
                    citationNumber: idx + 1,
                    sourceTitle: ""
                };
            });
            const fallbackText = `${mainText}\n\n` + reelItems.map((r, idx) => `🎥 *Reel #${idx + 1}: ${r.reelItem.title}*\n${r.reelItem.description}\nLink: ${r.reelItem.videoUrl}`).join("\n\n");
            return conn.msg.aiRichMessage(jid, [{ messageType: 2, messageText: mainText }, { messageType: 9, contentItemsMetadata: { contentType: 1, itemsMetadata: reelItems } }], { ...options, fallbackText, sources });
        },
        aiMemory: (jid, text, addedFacts = [], removedFacts = [], disclaimer = "", options = {}) => conn.sendMessage(jid, { text, contextInfo: options.contextInfo, messageContextInfo: { botMetadata: { memoryMetadata: { addedFacts: addedFacts.map((f, i) => ({ fact: f, factId: "fact_" + Date.now() + "_" + i })), removedFacts: removedFacts.map((f, i) => ({ fact: f, factId: "fact_" + Date.now() + "_" + i })), disclaimer } } } }, options),
        aiQuota: (jid, text, remainingQuota, expirationSecs = 86400, options = {}) => conn.sendMessage(jid, { text, contextInfo: options.contextInfo, messageContextInfo: { botMetadata: { botQuotaMetadata: { botFeatureQuotaMetadata: [{ featureType: 1, remainingQuota, expirationTimestamp: Math.floor(Date.now() / 1000) + expirationSecs }] } } } }, options),
        aiImagineMetadata: (jid, text, imagineType = 1, options = {}) => conn.sendMessage(jid, { text, contextInfo: options.contextInfo, messageContextInfo: { botMetadata: { imagineMetadata: { imagineType } } } }, options),
        aiProgress: (jid, description, steps = [], options = {}) => {
            let finalDescription = description;
            let finalSteps = steps;
            let finalOptions = options;

            if (Array.isArray(description)) {
                if (typeof steps === 'object' && !Array.isArray(steps)) {
                    finalOptions = steps;
                }
                finalSteps = description;
                finalDescription = finalSteps[finalSteps.length - 1] || "Thinking...";
            } else if (typeof description === 'object' && !Array.isArray(description) && steps.length === 0) {
                finalOptions = description;
                finalDescription = "Thinking...";
                finalSteps = [];
            }

            const mappedSteps = finalSteps.map(s => {
                if (typeof s === 'string') {
                    return { statusTitle: s, statusBody: "", status: 2, isReasoning: false, isEnhancedSearch: false };
                }
                return {
                    statusTitle: s.title || s.statusTitle || "",
                    statusBody: s.body || s.statusBody || "",
                    status: s.status || 2,
                    isReasoning: !!(s.isReasoning),
                    isEnhancedSearch: !!(s.isEnhancedSearch)
                };
            });

            return conn.sendMessage(jid, {
                text: finalDescription,
                contextInfo: finalOptions.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        progressIndicatorMetadata: {
                            progressDescription: finalDescription,
                            stepsMetadata: mappedSteps
                        }
                    }
                }
            }, finalOptions);
        },
        aiMessageOrigin: (jid, text, options = {}) => conn.sendMessage(jid, { text, contextInfo: options.contextInfo, messageContextInfo: { botMetadata: { botMessageOriginMetadata: { origins: [{ type: 0 }] } } } }, options),
        aiSources: (jid, text, sources = [], options = {}) => {
            let finalText = text;
            let finalSources = sources;
            let finalOptions = options;

            if (Array.isArray(text)) {
                if (typeof sources === 'object' && !Array.isArray(sources)) {
                    finalOptions = sources;
                }
                finalSources = text;
                finalText = "";
            }

            const mappedSources = finalSources.map((s, idx) => ({
                provider: s.provider || 1,
                thumbnailCdnUrl: s.thumbnail || s.thumbnailCdnUrl || "",
                sourceProviderUrl: s.url || s.sourceProviderUrl || "",
                sourceQuery: s.query || s.sourceQuery || "",
                faviconCdnUrl: s.favicon || s.faviconCdnUrl || "",
                citationNumber: s.citationNumber || (idx + 1),
                sourceTitle: s.title || s.sourceTitle || ""
            }));

            return conn.sendMessage(jid, {
                text: finalText,
                contextInfo: finalOptions.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        richResponseSourcesMetadata: {
                            sources: mappedSources
                        }
                    }
                }
            }, finalOptions);
        },
        aiFeedback: (jid, key, positive, text = "", options = {}) => conn.sendMessage(jid, { botFeedbackMessage: { messageKey: key, kind: positive ? 0 : 14, text } }, options),
        productCarousel: (jid, products, options = {}) => {
            const cards = products.map(p => ({
                product: {
                    productId: p.productId,
                    title: p.title || "",
                    description: p.description || "",
                    currencyCode: p.currencyCode || "IDR",
                    priceAmount1000: p.price ? p.price * 1000 : 0,
                    salePriceAmount1000: p.salePrice ? p.salePrice * 1000 : undefined,
                    url: p.url || "",
                    productImage: p.image
                },
                businessOwnerJid: p.businessOwnerJid || conn.user?.id || conn.user?.jid,
                title: p.title || "",
                body: p.body || "",
                footer: p.footer || "",
                buttons: p.buttons ? p.buttons.map(b => ({ name: b.name || "quick_reply", buttonParamsJson: JSON.stringify(b.params || {}) })) : undefined
            }));
            return conn.sendMessage(jid, { cards, text: options.text || "", footer: options.footer || "", contextInfo: options.contextInfo }, options);
        },

        // --- 🚀 CONVENIENCE NATIVE ALIASES ---
        createEvent: (jid, event, options) => conn.sendMessage(jid, { eventMessage: event }, options),
        scheduleCall: (jid, call, options) => conn.sendMessage(jid, { scheduledCallCreationMessage: call }, options),
        bcall: (jid, bcall, options) => conn.sendMessage(jid, { bcallMessage: { ...bcall, masterKey: bcall.masterKey || Buffer.alloc(32) } }, options),
        sendSurvey: (jid, survey, options = {}) => {
            const buildSurveyMetadata = (s = {}) => {
                const generateUUID = () => {
                    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
                        const r = Math.random() * 16 | 0;
                        const v = c === 'x' ? r : (r & 0x3 | 0x8);
                        return v.toString(16);
                    });
                };
                const randomNumericId = (len) => {
                    let result = '';
                    for (let i = 0; i < len; i++) {
                        result += Math.floor(Math.random() * 10);
                    }
                    return result;
                };

                const simonSessionId = s.simonSessionId || generateUUID();
                const tessaSessionId = s.tessaSessionId || generateUUID();
                const simonSurveyId = s.simonSurveyId || String(s.surveyId || randomNumericId(15));
                const requestId = s.requestId || generateUUID();
                const tessaRootId = s.tessaRootId || generateUUID();

                const invitationHeaderText = s.invitationHeaderText || "Bantu Kami Meningkatkan Layanan";
                const invitationBodyText = s.invitationBodyText || "Silakan berikan masukan Anda melalui survei singkat ini.";
                const invitationCtaText = s.invitationCtaText || "Mulai Survei";
                const invitationCtaUrl = s.invitationCtaUrl || "https://www.whatsapp.com/legal/privacy-policy";
                
                const surveyTitle = s.surveyTitle || "Survei Kepuasan";
                const surveyContinueButtonText = s.surveyContinueButtonText || "Lanjut";
                const surveySubmitButtonText = s.surveySubmitButtonText || "Kirim";

                let questions = [];
                if (s.questions && Array.isArray(s.questions) && s.questions.length > 0) {
                    questions = s.questions.map((q, idx) => {
                        const qOptions = (q.questionOptions || []).map((o, oIdx) => ({
                            stringValue: o.stringValue || String(oIdx + 1),
                            numericValue: typeof o.numericValue === 'number' ? o.numericValue : (oIdx + 1),
                            textTranslated: o.textTranslated || o.stringValue || String(oIdx + 1)
                        }));
                        return {
                            questionText: q.questionText || "Pertanyaan?",
                            questionId: q.questionId || `q${idx + 1}`,
                            questionOptions: qOptions
                        };
                    });
                } else {
                    questions = [
                        {
                            questionId: "q1",
                            questionText: "Bagaimana kualitas pelayanan kami?",
                            questionOptions: [
                                { stringValue: "1", numericValue: 1, textTranslated: "Sangat Buruk" },
                                { stringValue: "2", numericValue: 2, textTranslated: "Buruk" },
                                { stringValue: "3", numericValue: 3, textTranslated: "Cukup" },
                                { stringValue: "4", numericValue: 4, textTranslated: "Baik" },
                                { stringValue: "5", numericValue: 5, textTranslated: "Sangat Baik" }
                            ]
                        },
                        {
                            questionId: "q2",
                            questionText: "Apakah Anda bersedia merekomendasikan kami kepada teman Anda?",
                            questionOptions: [
                                { stringValue: "1", numericValue: 1, textTranslated: "Ya, pasti" },
                                { stringValue: "2", numericValue: 2, textTranslated: "Mungkin" },
                                { stringValue: "3", numericValue: 3, textTranslated: "Tidak" }
                            ]
                        }
                    ];
                }

                const privacyStatementFull = s.privacyStatementFull || "Tanggapan Anda aman dan diatur oleh Kebijakan Privasi WhatsApp.";
                const privacyStatementParts = s.privacyStatementParts && s.privacyStatementParts.length > 0
                    ? s.privacyStatementParts
                    : [
                        {
                            text: "Kebijakan Privasi",
                            url: "https://www.whatsapp.com/legal/privacy-policy"
                        }
                    ];

                return {
                    tessaSessionId,
                    simonSessionId,
                    simonSurveyId,
                    tessaRootId,
                    requestId,
                    tessaEvent: s.tessaEvent || "survey_invitation",
                    invitationHeaderText,
                    invitationBodyText,
                    invitationCtaText,
                    invitationCtaUrl,
                    surveyTitle,
                    questions,
                    surveyContinueButtonText,
                    surveySubmitButtonText,
                    privacyStatementFull,
                    privacyStatementParts,
                    feedbackToastText: s.feedbackToastText || "Terima kasih atas masukan Anda!"
                };
            };
            const metadata = buildSurveyMetadata(survey);
            const text = metadata.invitationBodyText || "Silakan berikan masukan Anda melalui survei singkat ini.";
            return conn.sendMessage(jid, {
                text,
                messageContextInfo: {
                    botMetadata: {
                        inThreadSurveyMetadata: metadata
                    }
                }
            }, options);
        },
        sendStickerPack: (jid, pack, options = {}) => {
            const stickers = (pack.stickers || []).map(s => ({
                fileName: s.fileName || "",
                isAnimated: !!s.isAnimated,
                emojis: Array.isArray(s.emojis) ? s.emojis : (s.emojis ? [s.emojis] : []),
                accessibilityLabel: s.accessibilityLabel || "",
                isLottie: !!s.isLottie,
                mimetype: s.mimetype || "image/webp"
            }));
            const content = {
                stickerPackMessage: {
                    stickerPackId: pack.id || pack.stickerPackId || "",
                    name: pack.name || "",
                    publisher: pack.publisher || "",
                    stickers,
                    caption: pack.caption || "",
                    packDescription: pack.description || pack.packDescription || "",
                    stickerPackOrigin: pack.origin !== undefined ? pack.origin : 0
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendQuizPoll: (jid, name, values, correctAnswerIndex = 0, options = {}) => {
            const pollOptions = values.map(val => ({ optionName: val }));
            const correctAnswer = pollOptions[correctAnswerIndex] || pollOptions[0];
            const content = {
                pollCreationMessage: {
                    name,
                    options: pollOptions,
                    selectableOptionsCount: 1,
                    pollType: 1, // QUIZ
                    correctAnswer,
                    contextInfo: options.contextInfo
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendPollResultSnapshot: (jid, name, votes, pollType = 0, options = {}) => {
            let pollVotes = [];
            if (Array.isArray(votes)) {
                pollVotes = votes.map(v => {
                    if (typeof v === 'string') {
                        return { optionName: v, optionVoteCount: 0 };
                    }
                    return {
                        optionName: v.optionName || v.name || "",
                        optionVoteCount: v.optionVoteCount !== undefined ? v.optionVoteCount : (v.count || 0)
                    };
                });
            } else if (typeof votes === 'object' && votes !== null) {
                pollVotes = Object.entries(votes).map(([optionName, optionVoteCount]) => ({
                    optionName,
                    optionVoteCount: Number(optionVoteCount)
                }));
            }
            const content = {
                pollResultSnapshotMessage: {
                    name,
                    pollVotes,
                    pollType,
                    contextInfo: options.contextInfo
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendNewsletterAdminInvite: (jid, invite, options = {}) => {
            const content = {
                newsletterAdminInviteMessage: {
                    newsletterJid: invite.newsletterJid || jid,
                    newsletterName: invite.newsletterName || "Admin Invite",
                    jpegThumbnail: invite.jpegThumbnail || invite.thumbnail || null,
                    caption: invite.caption || "",
                    inviteExpiration: invite.inviteExpiration || Math.floor(Date.now() / 1000) + (86400 * 7),
                    contextInfo: options.contextInfo
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusMusic: (text, music, options = {}) => {
            const attribution = {
                type: 2, // MUSIC
                attributionData: {
                    music: {
                        authorName: music?.authorName || "",
                        songId: music?.songId || "",
                        title: music?.title || "",
                        author: music?.author || music?.authorName || "",
                        artistAttribution: music?.artistAttribution || music?.authorName || "",
                        isExplicit: !!music?.isExplicit
                    }
                }
            };
            const content = {
                extendedTextMessage: {
                    text,
                    contextInfo: {
                        statusAttributionType: 0,
                        statusAttributions: [attribution]
                    }
                }
            };
            return conn.relayMessage('status@broadcast', content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusWearable: (text, glassesType = "RAY_BAN_META_GLASSES", options = {}) => {
            let source = 1; // RAY_BAN_META_GLASSES
            if (glassesType === "OAKLEY_META_GLASSES" || glassesType === 2) source = 2;
            if (glassesType === "HYPERNOVA_GLASSES" || glassesType === 3) source = 3;

            const attribution = {
                type: 4, // WEARABLE
                attributionData: {
                    rlAttribution: {
                        source
                    }
                }
            };
            const content = {
                extendedTextMessage: {
                    text,
                    contextInfo: {
                        statusAttributionType: 0,
                        statusAttributions: [attribution]
                    }
                }
            };
            return conn.relayMessage('status@broadcast', content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusExternalShare: (text, share, options = {}) => {
            const attribution = {
                type: 2, // EXTERNAL_SHARE
                attributionData: {
                    externalShare: {
                        actionUrl: share?.actionUrl || "",
                        source: Number(share?.source) || 0,
                        duration: Number(share?.duration) || 0,
                        actionFallbackUrl: share?.actionFallbackUrl || ""
                    }
                }
            };
            const content = {
                extendedTextMessage: {
                    text,
                    contextInfo: {
                        statusAttributionType: 0,
                        statusAttributions: [attribution]
                    }
                }
            };
            return conn.relayMessage('status@broadcast', content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusAiCreated: (text, source = 1, options = {}) => {
            const attribution = {
                type: 7, // AI_CREATED
                attributionData: {
                    aiCreatedAttribution: {
                        source: Number(source) || 1
                    }
                }
            };
            const content = {
                extendedTextMessage: {
                    text,
                    contextInfo: {
                        statusAttributionType: 0,
                        statusAttributions: [attribution]
                    }
                }
            };
            return conn.relayMessage('status@broadcast', content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusReshare: (text, reshare, options = {}) => {
            const attribution = {
                type: 1, // RESHARE
                attributionData: {
                    statusReshare: {
                        source: Number(reshare?.source) || 0,
                        metadata: reshare?.metadata ? {
                            duration: Number(reshare?.metadata?.duration) || 0,
                            channelJid: reshare?.metadata?.channelJid || "",
                            channelMessageId: Number(reshare?.metadata?.channelMessageId) || 0,
                            hasMultipleReshares: !!reshare?.metadata?.hasMultipleReshares
                        } : undefined
                    }
                }
            };
            const content = {
                extendedTextMessage: {
                    text,
                    contextInfo: {
                        statusAttributionType: 0,
                        statusAttributions: [attribution]
                    }
                }
            };
            return conn.relayMessage('status@broadcast', content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusCloseFriends: (content, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const messageKey = Object.keys(baseMessage)[0];
            if (messageKey && baseMessage[messageKey]) {
                baseMessage[messageKey].contextInfo = {
                    ...baseMessage[messageKey].contextInfo,
                    statusAudienceMetadata: {
                        audienceType: 1 // CLOSE_FRIENDS
                    }
                };
            }
            return conn.relayMessage('status@broadcast', baseMessage, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendInvoice: (jid, invoice, options) => conn.sendMessage(jid, { invoiceMessage: invoice }, options),
        sendOrder: (jid, order, options) => conn.sendMessage(jid, { orderMessage: order }, options),
        sendComment: (jid, text, key, options) => conn.sendMessage(jid, { commentMessage: { message: { conversation: text }, targetMessageKey: key } }, options),
        sendPollResult: (jid, pollResult, options) => conn.sendMessage(jid, { pollResultSnapshotMessage: pollResult }, options),
        sendStatusNotification: (jid, responseKey, originalKey, notificationType = 2, options = {}) => {
            const content = {
                statusNotificationMessage: {
                    responseMessageKey: responseKey,
                    originalMessageKey: originalKey,
                    type: notificationType
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusMention: (jid, quotedStatus, options = {}) => {
            const content = {
                statusMentionMessage: {
                    quotedStatus: quotedStatus.message || quotedStatus
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusStickerInteraction: (jid, statusKey, stickerKey = "", type = 1, options = {}) => {
            const content = {
                statusStickerInteractionMessage: {
                    key: statusKey,
                    stickerKey,
                    type
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusQuestionAnswer: (jid, questionKey, answerText, options = {}) => {
            const content = {
                statusQuestionAnswerMessage: {
                    key: questionKey,
                    text: answerText
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusQuotedMessage: (jid, text, originalStatusId, type = 1, thumbnail = null, options = {}) => {
            const content = {
                statusQuotedMessage: {
                    type,
                    text,
                    thumbnail,
                    originalStatusId
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendPaymentRequest: (jid, amount, currency = "IDR", expirationSeconds = 86400, options = {}) => {
            const content = {
                requestPaymentMessage: {
                    currencyCodeIso4217: currency,
                    amount1000: amount * 1000,
                    requestFrom: jid,
                    expiryTimestamp: Math.floor(Date.now() / 1000) + expirationSeconds,
                    amount: {
                        value: amount * 1000,
                        offset: 1000,
                        currencyCode: currency
                    }
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendPaymentReceipt: (jid, amount, currency = "IDR", noteText = "", requestMessageKey = null, options = {}) => {
            return conn.sendMessage(jid, {
                sendPaymentMessage: {
                    noteMessage: {
                        extendedTextMessage: {
                            text: noteText || `Pembayaran sebesar ${currency} ${amount.toLocaleString()} telah dikirim.`
                        }
                    },
                    requestMessageKey: requestMessageKey || undefined
                }
            }, options);
        },
        declinePaymentRequest: (jid, requestKey, options = {}) => {
            const content = {
                declinePaymentRequestMessage: {
                    key: requestKey
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        cancelPaymentRequest: (jid, requestKey, options = {}) => {
            const content = {
                cancelPaymentRequestMessage: {
                    key: requestKey
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendGroupInvite: (jid, inviteCode, groupJid, groupName, caption = "", expirationInSeconds = 259200, thumbnail = null, options = {}) => {
            const content = {
                groupInviteMessage: {
                    inviteCode,
                    groupJid,
                    groupName,
                    caption,
                    inviteExpiration: Math.floor(Date.now() / 1000) + expirationInSeconds,
                    jpegThumbnail: thumbnail,
                    contextInfo: options.contextInfo
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        requestPhoneNumber: (jid, options = {}) => {
            const content = {
                requestPhoneNumberMessage: {
                    contextInfo: options.contextInfo
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendPlaceholder: (jid, type = 0, options = {}) => {
            const content = {
                placeholderMessage: {
                    type
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendProduct: (jid, businessOwnerJid, product, options) => conn.sendMessage(jid, { productMessage: { product, businessOwnerJid } }, options),
        sendCatalog: async (jid, businessOwnerJid, title, description, imageOrUrl = null, options = {}) => {
            let catalogImage = undefined;
            if (imageOrUrl) {
                const { prepareWAMessageMedia } = require("./messages");
                const mediaContent = typeof imageOrUrl === 'string' ? { url: imageOrUrl } : imageOrUrl;
                const media = await prepareWAMessageMedia({ image: mediaContent }, { upload: conn.waUploadToServer }).catch(() => null);
                if (media?.imageMessage) {
                    catalogImage = media.imageMessage;
                }
            }
            return conn.sendMessage(jid, {
                productMessage: {
                    businessOwnerJid: businessOwnerJid || conn.user?.id || conn.user?.jid || "",
                    catalog: {
                        title: title || "",
                        description: description || "",
                        catalogImage
                    }
                }
            }, options);
        },
        sendProductList: async (jid, title, text, footer, buttonText, sections = [], businessOwnerJid = "", options = {}) => {
            const mappedSections = sections.map(sec => ({
                title: sec.title || "",
                products: (sec.products || []).map(p => ({
                    productId: typeof p === 'string' ? p : p.productId
                }))
            }));

            return conn.sendMessage(jid, {
                title: title || "",
                buttonText: buttonText || "",
                footer: footer || "",
                text: text || "",
                productList: mappedSections,
                businessOwnerJid: businessOwnerJid || conn.user?.id || conn.user?.jid || "",
                contextInfo: options.contextInfo,
                thumbnail: options.thumbnail
            }, options);
        },
        sendLiveLocation: (jid, liveLocation, options) => conn.sendMessage(jid, { liveLocationMessage: liveLocation }, options),
        replyQuestion: (jid, text, key, options) => conn.sendMessage(jid, { questionResponseMessage: { key, text } }, options),
        quoteStatus: (jid, status, options) => conn.sendMessage(jid, { statusQuotedMessage: status }, options),
        interactStatusSticker: (jid, interaction, options) => conn.sendMessage(jid, { statusStickerInteractionMessage: interaction }, options),
        pinMessage: async (jid, key, durationInSeconds = 86400, options = {}) => {
            const content = {
                pinInChatMessage: {
                    key,
                    type: 1, // PIN_FOR_ALL
                    senderTimestampMs: Date.now()
                },
                messageContextInfo: {
                    messageAddOnDurationInSecs: durationInSeconds
                }
            };
            await conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "PIN_MSG" }, message: content };
        },
        unpinMessage: async (jid, key, options = {}) => {
            const content = {
                pinInChatMessage: {
                    key,
                    type: 2, // UNPIN_FOR_ALL
                    senderTimestampMs: Date.now()
                }
            };
            await conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "UNPIN_MSG" }, message: content };
        },
        keepMessage: async (jid, key, keepType = 1, options = {}) => {
            const content = {
                keepInChatMessage: {
                    key,
                    keepType,
                    timestampMs: Date.now()
                }
            };
            await conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "KEEP_MSG" }, message: content };
        },
        sendStatusQuestion: (text, options) => conn.sendMessage('status@broadcast', { statusQuestionAnswerMessage: { text } }, options),
        sendCallLog: (jid, call, options) => conn.sendMessage(jid, { callLogMesssage: call }, options),
        sendHistoryNotice: (jid, notice, options) => conn.sendMessage(jid, { messageHistoryNotice: notice }, options),
        sendChatBundle: (jid, bundle, options) => conn.sendMessage(jid, { messageHistoryBundle: { ...bundle, mimetype: 'application/octet-stream', mediaKeyTimestamp: Math.floor(Date.now() / 1000) } }, options),
        sendEncReaction: (jid, enc, options) => conn.sendMessage(jid, { encReactionMessage: enc }, options),
        syncStickers: (hashes, source = "manual", options) => conn.sendMessage(conn.user.id, { stickerSyncRmrMessage: { filehash: hashes, rmrSource: source, requestTimestamp: Math.floor(Date.now() / 1000) } }, options),
        requestResend: (key, options) => conn.sendMessage(key.remoteJid, { protocolMessage: { key: key, type: 5, placeholderMessageResendRequest: [{ messageKey: key }] } }, options),
        sendPaymentInvite: (jid, type = 1, options) => conn.sendMessage(jid, { paymentInviteMessage: { serviceType: type, expiryTimestamp: Math.floor(Date.now() / 1000) + 86400 } }, options),
        sendPollV5: (jid, poll, options) => conn.sendMessage(jid, { pollCreationMessageV5: poll }, options),
        sendVideoNote: async (jid, pathOrBuffer, options = {}) => {
            const { prepareWAMessageMedia } = require("./messages");
            const media = await prepareWAMessageMedia({ video: pathOrBuffer }, {
                upload: conn.waUploadToServer,
                mediaType: 'video',
                ...options
            });
            if (!media.videoMessage) throw new Error("Failed to prepare video message");
            const ptvMessage = {
                ...media.videoMessage,
                gifPlayback: false
            };
            await conn.relayMessage(jid, { ptvMessage }, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "PTV_MSG" }, message: { ptvMessage } };
        },
        sendImagePoll: async (jid, name, optionsArray, options = {}) => {
            const formattedOptions = [];
            for (const opt of optionsArray) {
                let imgUrl = null;
                if (opt.image) {
                    imgUrl = await prepareMediaUrl(opt.image, options);
                }
                formattedOptions.push({
                    optionName: opt.text,
                    optionImage: imgUrl ? { imagePreviewUrl: imgUrl, imageHighResUrl: imgUrl } : null
                });
            }
            const content = {
                pollCreationOptionImageMessage: {
                    name,
                    options: formattedOptions,
                    selectableOptionsCount: options.selectableCount || 1
                }
            };
            await conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "POLL_IMG" }, message: content };
        },
        editScheduledCall: async (jid, callKey, title, timestampMs, editType = 2, callType = 1, options = {}) => {
            const content = {
                scheduledCallEditMessage: {
                    key: callKey,
                    editMessage: {
                        callType,
                        title,
                        scheduledTimestampMs: timestampMs
                    },
                    editType
                }
            };
            await conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "CALL_EDIT" }, message: content };
        },
        sendAIReminder: async (jid, text, timestampMs, frequency = 1, options = {}) => {
            const content = {
                extendedTextMessage: { text: `⏰ *AI Reminder:* "${text}"` }
            };
            const botMetadata = {
                reminderMetadata: {
                    action: 2, // CREATE
                    name: text,
                    nextTriggerTimestamp: timestampMs > 9999999999 ? Math.floor(timestampMs / 1000) : timestampMs,
                    frequency
                }
            };
            const fullContent = {
                ...content,
                messageContextInfo: {
                    deviceListMetadata: {},
                    deviceListMetadataVersion: 2,
                    botMetadata
                }
            };
            await conn.relayMessage(jid, fullContent, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "AI_REMIND" }, message: fullContent };
        },
        sendLottieSticker: async (jid, pathOrBuffer, options = {}) => {
            const { prepareWAMessageMedia } = require("./messages");
            const media = await prepareWAMessageMedia({ sticker: pathOrBuffer }, {
                upload: conn.waUploadToServer,
                mediaType: 'sticker',
                ...options
            });
            if (!media.stickerMessage) throw new Error("Failed to prepare sticker message");
            const content = {
                lottieStickerMessage: {
                    ...media.stickerMessage
                }
            };
            await conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "LOTTIE_STICKER" }, message: content };
        },
        sendAiSticker: async (jid, pathOrBuffer, options = {}) => {
            const { prepareWAMessageMedia } = require("./messages");
            const media = await prepareWAMessageMedia({ sticker: pathOrBuffer }, {
                upload: conn.waUploadToServer,
                mediaType: 'sticker',
                ...options
            });
            if (!media.stickerMessage) throw new Error("Failed to prepare sticker message");
            const content = {
                stickerMessage: {
                    ...media.stickerMessage,
                    isAiSticker: true
                }
            };
            await conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "AI_STICKER" }, message: content };
        },
        sendSticker: async (jid, content, options = {}) => {
            let buffer;
            try {
                const stickerModule = await import('wa-sticker-formatter');
                const Sticker = stickerModule.Sticker || stickerModule.default?.Sticker;
                const StickerTypes = stickerModule.StickerTypes || stickerModule.default?.StickerTypes;
                let input = content.sticker;
                if (typeof input === 'object' && input && input.url) {
                    input = input.url;
                }
                const sticker = new Sticker(input, {
                    pack: content.packname || 'FreeZeeHost Pack',
                    author: content.author || 'Bot',
                    type: StickerTypes.FULL,
                    quality: options.quality || 70
                });
                buffer = await sticker.toBuffer();
            } catch (err) {
                console.log("[DEBUG] wa-sticker-formatter failed, using raw buffer/path:", err.message);
                const input = content.sticker;
                if (Buffer.isBuffer(input)) {
                    buffer = input;
                } else if (typeof input === 'string') {
                    const fs = require('fs');
                    if (fs.existsSync(input)) {
                        buffer = fs.readFileSync(input);
                    } else {
                        throw new Error("Invalid sticker path or formatter failed");
                    }
                } else if (input && input.url) {
                    const axios = require('axios');
                    const res = await axios.get(input.url, { responseType: 'arraybuffer' });
                    buffer = Buffer.from(res.data);
                } else {
                    throw new Error("Invalid sticker input");
                }
            }
            return conn.sendMessage(jid, { sticker: buffer }, options);
        },
        sendMediaWithAnnotations: async (jid, mediaType, pathOrBuffer, annotations = [], options = {}) => {
            const { prepareWAMessageMedia } = require("./messages");
            const mediaObj = {};
            mediaObj[mediaType] = pathOrBuffer;
            const media = await prepareWAMessageMedia(mediaObj, {
                upload: conn.waUploadToServer,
                mediaType,
                ...options
            });
            const key = mediaType + "Message";
            if (!media[key]) throw new Error(`Failed to prepare ${mediaType} message`);
            
            const mappedAnnotations = annotations.map(ann => {
                let polygonVertices = ann.polygonVertices || [
                    { x: 100, y: 100 }, { x: 900, y: 100 }, { x: 900, y: 900 }, { x: 100, y: 900 }
                ];
                let action = {};
                if (ann.action) {
                    if (ann.action.type === 'location') {
                        action.location = {
                            latitude: Number(ann.action.data.latitude) || 0,
                            longitude: Number(ann.action.data.longitude) || 0,
                            name: ann.action.data.name || ""
                        };
                    } else if (ann.action.type === 'link') {
                        action.tapAction = {
                            title: ann.action.data.title || "",
                            tapUrl: ann.action.data.url || ""
                        };
                    } else if (ann.action.type === 'newsletter') {
                        action.newsletter = {
                            newsletterJid: ann.action.data.newsletterJid || "",
                            newsletterName: ann.action.data.newsletterName || "",
                            serverMessageId: Number(ann.action.data.serverMessageId) || 0
                        };
                    }
                }
                return {
                    polygonVertices: polygonVertices.map(v => ({ x: Number(v.x), y: Number(v.y) })),
                    shouldSkipConfirmation: !!ann.shouldSkipConfirmation,
                    ...action
                };
            });

            media[key].interactiveAnnotations = mappedAnnotations;
            
            const message = {};
            message[key] = media[key];
            
            return conn.relayMessage(jid, message, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendLimitSharing: (jid, sharingLimited, trigger = 1, initiatedByMe = true, options = {}) => {
            return conn.sendMessage(jid, {
                limitSharingMessage: {
                    sharingLimited: !!sharingLimited,
                    trigger: Number(trigger) || 1,
                    limitSharingSettingTimestamp: Math.floor(Date.now() / 1000),
                    initiatedByMe: !!initiatedByMe
                }
            }, options);
        },
        sendPollV2: (jid, poll, options = {}) => {
            const pollOptions = poll.options || poll.values || [];
            return conn.sendMessage(jid, {
                pollCreationMessageV2: {
                    name: poll.name || "",
                    options: pollOptions.map(opt => ({ optionName: typeof opt === 'string' ? opt : (opt.optionName || "") })),
                    selectableOptionsCount: Number(poll.selectableOptionsCount || poll.selectableCount) || 1
                }
            }, options);
        },
        sendPollV3: (jid, poll, options = {}) => {
            const pollOptions = poll.options || poll.values || [];
            return conn.sendMessage(jid, {
                pollCreationMessageV3: {
                    name: poll.name || "",
                    options: pollOptions.map(opt => ({ optionName: typeof opt === 'string' ? opt : (opt.optionName || "") })),
                    selectableOptionsCount: Number(poll.selectableOptionsCount || poll.selectableCount) || 1
                }
            }, options);
        },
        setDisappearingMode: (jid, durationSecs, options = {}) => {
            return conn.sendMessage(jid, { disappearingMessagesInChat: durationSecs }, options);
        },
        sendStyledText: (jid, text, font = 0, textColor = null, backgroundColor = null, options = {}) => {
            return conn.sendMessage(jid, { text }, { font, textColor, backgroundColor, ...options });
        },
        editMessage: (jid, key, text, options = {}) => {
            return conn.sendMessage(jid, { text, edit: key }, options);
        },
        setStatusPrivacy: (mode, userJids = []) => {
            if (typeof conn.appPatch !== 'function') throw new Error("appPatch is not available on socket connection");
            const modeInt = typeof mode === 'string' ? {
                'ALLOW_LIST': 0,
                'DENY_LIST': 1,
                'CONTACTS': 2,
                'CLOSE_FRIENDS': 3
            }[mode.toUpperCase()] : Number(mode);
            return conn.appPatch({
                type: 'regular',
                apiVersion: 1,
                operation: 1, // SET
                index: ['setting_statusPrivacy'],
                syncAction: {
                    statusPrivacy: {
                        mode: isNaN(modeInt) ? 2 : modeInt,
                        userJid: userJids
                    }
                }
            });
        },
        muteStatus: (jid, muted = true) => {
            if (typeof conn.appPatch !== 'function') throw new Error("appPatch is not available on socket connection");
            return conn.appPatch({
                type: 'regular_low',
                apiVersion: 1,
                operation: 1, // SET
                index: ['user_status_mute', jid],
                syncAction: {
                    userStatusMuteAction: {
                        muted: !!muted
                    }
                }
            });
        },
        setFavorite: (jid, isFavorite = true) => {
            if (typeof conn.appPatch !== 'function') throw new Error("appPatch is not available on socket connection");
            return conn.appPatch({
                type: 'regular_low',
                apiVersion: 1,
                operation: isFavorite ? 1 : 2, // SET or REMOVE
                index: ['favorites', jid],
                syncAction: {
                    favoritesAction: {
                        favorites: isFavorite ? [{ id: jid }] : []
                    }
                }
            });
        },
        lockChat: (jid, locked = true) => {
            if (typeof conn.appPatch !== 'function') throw new Error("appPatch is not available on socket connection");
            return conn.appPatch({
                type: 'regular_high',
                apiVersion: 1,
                operation: 1, // SET
                index: ['lock_chat', jid],
                syncAction: {
                    lockChatAction: {
                        locked: !!locked
                    }
                }
            });
        },
        editChatNote: (jid, content, deleted = false) => {
            if (typeof conn.appPatch !== 'function') throw new Error("appPatch is not available on socket connection");
            return conn.appPatch({
                type: 'regular',
                apiVersion: 1,
                operation: 1, // SET
                index: ['note_edit', jid],
                syncAction: {
                    noteEditAction: {
                        type: 1, // UNSTRUCTURED
                        chatJid: jid,
                        createdAt: Date.now(),
                        deleted,
                        unstructuredContent: content
                    }
                }
            });
        },
        setLocale: (locale) => {
            if (typeof conn.appPatch !== 'function') throw new Error("appPatch is not available on socket connection");
            return conn.appPatch({
                type: 'regular',
                apiVersion: 1,
                operation: 1, // SET
                index: ['setting_locale'],
                syncAction: {
                    localeSetting: {
                        locale
                    }
                }
            });
        },
        setUnarchiveChats: (unarchive = true) => {
            if (typeof conn.appPatch !== 'function') throw new Error("appPatch is not available on socket connection");
            return conn.appPatch({
                type: 'regular',
                apiVersion: 1,
                operation: 1, // SET
                index: ['setting_unarchiveChats'],
                syncAction: {
                    unarchiveChatsSetting: {
                        unarchiveChats: !!unarchive
                    }
                }
            });
        },
        setTimeFormat: (is24Hour = true) => {
            if (typeof conn.appPatch !== 'function') throw new Error("appPatch is not available on socket connection");
            return conn.appPatch({
                type: 'regular',
                apiVersion: 1,
                operation: 1, // SET
                index: ['setting_timeFormat'],
                syncAction: {
                    timeFormatAction: {
                        isTwentyFourHourFormatEnabled: !!is24Hour
                    }
                }
            });
        },
        sendGroupEvent: async (jid, event, options = {}) => {
            const content = {
                eventMessage: {
                    name: event.name || "",
                    description: event.description || "",
                    startTime: event.startTime,
                    endTime: event.endTime,
                    location: event.location, // LocationMessage structure
                    joinLink: event.joinLink || "",
                    isCanceled: event.isCanceled || false,
                    isScheduleCall: event.isScheduleCall || false,
                    hasReminder: event.hasReminder || false,
                    reminderOffsetSec: event.reminderOffsetSec || 0,
                    extraGuestsAllowed: event.extraGuestsAllowed || false,
                    contextInfo: options.contextInfo
                }
            };
            await conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
            return { key: { remoteJid: jid, fromMe: true, id: options.messageId || "EVENT_MSG" }, message: content };
        },
        sendAlbum: async (jid, medias, options = {}) => {
            const { prepareWAMessageMedia } = require("./messages");
            const imageCount = medias.filter(m => m.image).length;
            const videoCount = medias.filter(m => m.video).length;
            const albumMessageId = options.messageId || generateMessageID();
            const albumKey = { remoteJid: jid, fromMe: true, id: albumMessageId };

            const albumPlaceholder = {
                albumMessage: {
                    expectedImageCount: imageCount,
                    expectedVideoCount: videoCount,
                    contextInfo: options.contextInfo
                }
            };
            await conn.relayMessage(jid, albumPlaceholder, { messageId: albumMessageId });

            let index = 0;
            const results = [];
            for (const media of medias) {
                const mediaId = generateMessageID();
                const type = media.image ? 'image' : 'video';
                const upload = conn.waUploadToServer;
                const mediaObject = media.image ? { image: media.image } : { video: media.video };
                const prepared = await prepareWAMessageMedia(mediaObject, {
                    upload,
                    mediaType: type,
                    ...options
                });
                
                const key = type === 'image' ? 'imageMessage' : 'videoMessage';
                if (!prepared[key]) throw new Error(`Failed to prepare ${type} message for album`);
                if (media.caption) prepared[key].caption = media.caption;
                
                const content = {
                    [key]: prepared[key],
                    messageContextInfo: {
                        messageAssociation: {
                            associationType: 1, // MEDIA_ALBUM
                            parentMessageKey: albumKey,
                            messageIndex: index
                        }
                    }
                };
                await conn.relayMessage(jid, content, {
                    messageId: mediaId,
                    ...options
                });
                results.push({ key: { remoteJid: jid, fromMe: true, id: mediaId }, message: content });
                index++;
            }
            return { albumKey, medias: results };
        },
        sendNewsletterFollowerInvite: (jid, invite, options = {}) => {
            const content = {
                newsletterFollowerInviteMessageV2: {
                    newsletterJid: invite.newsletterJid || jid,
                    newsletterName: invite.newsletterName || "Follow Invite",
                    jpegThumbnail: invite.jpegThumbnail || invite.thumbnail || null,
                    caption: invite.caption || "",
                    contextInfo: options.contextInfo
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendContact: (jid, contact, options = {}) => {
            const content = {
                contactMessage: {
                    displayName: contact.displayName || contact.name || "",
                    vcard: contact.vcard || ""
                }
            };
            return conn.sendMessage(jid, content, options);
        },
        sendContactsArray: (jid, contacts, displayName = "", options = {}) => {
            const formattedContacts = contacts.map(c => ({
                displayName: c.displayName || c.name || "",
                vcard: c.vcard || ""
            }));
            const content = {
                contactsArrayMessage: {
                    displayName: displayName || (formattedContacts[0]?.displayName ? `${formattedContacts[0].displayName} & others` : "Contacts"),
                    contacts: formattedContacts
                }
            };
            return conn.sendMessage(jid, content, options);
        },
        sendLocation: (jid, location, options = {}) => {
            const content = {
                locationMessage: {
                    degreesLatitude: location.degreesLatitude || location.latitude || 0,
                    degreesLongitude: location.degreesLongitude || location.longitude || 0,
                    name: location.name || "",
                    address: location.address || "",
                    url: location.url || "",
                    comment: location.comment || "",
                    jpegThumbnail: location.jpegThumbnail || location.thumbnail || null
                }
            };
            return conn.sendMessage(jid, content, options);
        },
        sendEncEventResponse: (jid, eventKey, options = {}) => {
            const content = {
                encEventResponseMessage: {
                    eventCreationMessageKey: eventKey,
                    encPayload: options.encPayload || Buffer.alloc(0),
                    encIv: options.encIv || Buffer.alloc(0)
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendEncComment: (jid, targetKey, options = {}) => {
            const content = {
                encCommentMessage: {
                    targetMessageKey: targetKey,
                    encPayload: options.encPayload || Buffer.alloc(0),
                    encIv: options.encIv || Buffer.alloc(0)
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendSecretEncrypted: (jid, targetKey, secretEncType = 1, options = {}) => {
            const content = {
                secretEncryptedMessage: {
                    targetMessageKey: targetKey,
                    encPayload: options.encPayload || Buffer.alloc(0),
                    encIv: options.encIv || Buffer.alloc(0),
                    secretEncType
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendPollV4: (jid, poll, options = {}) => {
            const content = {
                pollCreationMessageV4: poll
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendPollResultSnapshotV3: (jid, name, votes, pollType = 0, options = {}) => {
            let pollVotes = [];
            if (Array.isArray(votes)) {
                pollVotes = votes.map(v => {
                    if (typeof v === 'string') {
                        return { optionName: v, optionVoteCount: 0 };
                    }
                    return {
                        optionName: v.optionName || v.name || "",
                        optionVoteCount: v.optionVoteCount !== undefined ? v.optionVoteCount : (v.count || 0)
                    };
                });
            } else if (typeof votes === 'object' && votes !== null) {
                pollVotes = Object.entries(votes).map(([optionName, optionVoteCount]) => ({
                    optionName,
                    optionVoteCount: Number(optionVoteCount)
                }));
            }
            const content = {
                pollResultSnapshotMessageV3: {
                    name,
                    pollVotes,
                    pollType,
                    contextInfo: options.contextInfo
                }
            };
            return conn.relayMessage(jid, content, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusAddYours: (content, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const contentMsg = {
                statusAddYours: {
                    message: baseMessage
                }
            };
            return conn.relayMessage('status@broadcast', contentMsg, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusGroupStatus: (content, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const contentMsg = {
                groupStatusMessage: {
                    message: baseMessage
                }
            };
            return conn.relayMessage('status@broadcast', contentMsg, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusGroupStatusV2: (content, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const contentMsg = {
                groupStatusMessageV2: {
                    message: baseMessage
                }
            };
            return conn.relayMessage('status@broadcast', contentMsg, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendQuestion: (jid, content, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const contentMsg = {
                questionMessage: {
                    message: baseMessage
                }
            };
            return conn.relayMessage(jid, contentMsg, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendQuestionReply: (jid, content, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const contentMsg = {
                questionReplyMessage: {
                    message: baseMessage
                }
            };
            return conn.relayMessage(jid, contentMsg, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        sendStatusGroupMention: (content, groupJidOrOptions, options = {}) => {
            let groupJid = "";
            let opt = options;
            if (typeof groupJidOrOptions === 'string') {
                groupJid = groupJidOrOptions;
            } else if (groupJidOrOptions && typeof groupJidOrOptions === 'object') {
                opt = groupJidOrOptions;
                groupJid = opt.groupJid || "";
            }
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const mtype = Object.keys(baseMessage)[0];
            if (baseMessage[mtype]) {
                baseMessage[mtype].contextInfo = baseMessage[mtype].contextInfo || {};
                baseMessage[mtype].contextInfo.isGroupStatus = true;
                if (groupJid) {
                    baseMessage[mtype].contextInfo.groupMentions = baseMessage[mtype].contextInfo.groupMentions || [];
                    if (!baseMessage[mtype].contextInfo.groupMentions.some(g => g.groupJid === groupJid)) {
                        baseMessage[mtype].contextInfo.groupMentions.push({ groupJid, groupSubject: "" });
                    }
                }
            }
            const contentMsg = {
                groupStatusMentionMessage: {
                    message: baseMessage
                }
            };
            return conn.relayMessage('status@broadcast', contentMsg, {
                messageId: opt.messageId || generateMessageID(),
                ...opt
            });
        },
        sendAssociatedChild: (jid, content, options = {}) => {
            let baseMessage = typeof content === 'string' ? { extendedTextMessage: { text: content } } : content;
            const contentMsg = {
                associatedChildMessage: {
                    message: baseMessage
                }
            };
            return conn.relayMessage(jid, contentMsg, {
                messageId: options.messageId || generateMessageID(),
                ...options
            });
        },
        aiIncognito: (jid, text, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        botThreadInfo: {
                            clientInfo: {
                                type: 2 // INCOGNITO
                            }
                        }
                    }
                }
            }, options);
        },
        aiRegenerate: (jid, targetKey, timestampMs = Date.now(), options = {}) => {
            return conn.sendMessage(jid, {
                text: "",
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        regenerateMetadata: {
                            messageKey: targetKey,
                            responseTimestampMs: timestampMs
                        }
                    }
                }
            }, options);
        },
        aiTransparency: (jid, text, disclaimerText, hcaId = "", type = 1, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        sessionTransparencyMetadata: {
                            disclaimerText,
                            hcaId,
                            sessionTransparencyType: type
                        }
                    }
                }
            }, options);
        },
        aiAgeCollection: (jid, text, eligible = true, shouldTrigger = false, type = 0, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        botAgeCollectionMetadata: {
                            ageCollectionEligible: eligible,
                            shouldTriggerAgeCollectionOnClient: shouldTrigger,
                            ageCollectionType: type
                        }
                    }
                }
            }, options);
        },
        aiVerification: (jid, text, proofs = [], options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        verificationMetadata: {
                            proofs
                        }
                    }
                }
            }, options);
        },
        aiUnifiedResponse: (jid, text, primaryResponseId, surveyCtaHasRendered = false, mediaDetails = [], options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        unifiedResponseMutation: {
                            sbsMetadata: {
                                primaryResponseId,
                                surveyCtaHasRendered
                            },
                            mediaDetailsMetadataList: mediaDetails
                        }
                    }
                }
            }, options);
        },
        aiAvatar: (jid, text, sentiment, behaviorGraph, action, intensity, wordCount, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        avatarMetadata: {
                            sentiment: Number(sentiment) || 0,
                            behaviorGraph: behaviorGraph || "",
                            action: Number(action) || 0,
                            intensity: Number(intensity) || 0,
                            wordCount: Number(wordCount) || 0
                        }
                    }
                }
            }, options);
        },
        aiLinkedAccounts: (jid, text, accounts = [], acAuthTokens = null, acErrorCode = 0, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        botLinkedAccountsMetadata: {
                            accounts: accounts.map(a => ({ type: Number(a.type) || 0 })),
                            acAuthTokens: typeof acAuthTokens === 'string' ? Buffer.from(acAuthTokens) : (acAuthTokens || Buffer.alloc(0)),
                            acErrorCode: Number(acErrorCode) || 0
                        }
                    }
                }
            }, options);
        },
        aiMemu: (jid, text, faceImages = [], options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        memuMetadata: {
                            faceImages: faceImages.map(img => ({
                                fileSha256: img.fileSha256 || "",
                                mediaKey: img.mediaKey || "",
                                fileEncSha256: img.fileEncSha256 || "",
                                directPath: img.directPath || "",
                                mediaKeyTimestamp: Number(img.mediaKeyTimestamp) || 0,
                                mimetype: img.mimetype || "",
                                orientationType: Number(img.orientationType) || 1
                            }))
                        }
                    }
                }
            }, options);
        },
        aiPromotion: (jid, text, promotionType = 0, buttonTitle = "", options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        botPromotionMessageMetadata: {
                            promotionType: Number(promotionType) || 0,
                            buttonTitle: buttonTitle || ""
                        }
                    }
                }
            }, options);
        },
        aiModeSelection: (jid, text, modes = [], options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        botModeSelectionMetadata: {
                            mode: modes.map(m => Number(m) || 0)
                        }
                    }
                }
            }, options);
        },
        aiSession: (jid, text, sessionId, sessionSource = 0, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        sessionMetadata: {
                            sessionId: sessionId || "",
                            sessionSource: Number(sessionSource) || 0
                        }
                    }
                }
            }, options);
        },
        aiCapabilities: (jid, text, capabilities = [], options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        capabilityMetadata: {
                            capabilities: capabilities.map(c => Number(c) || 0)
                        }
                    }
                }
            }, options);
        },
        aiRendering: (jid, text, keywords = [], options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        renderingMetadata: {
                            keywords: keywords.map(kw => ({
                                value: kw.value || "",
                                associatedPrompts: kw.associatedPrompts || []
                            }))
                        }
                    }
                }
            }, options);
        },
        aiMetrics: (jid, text, destinationId = "", destinationEntryPoint = 0, threadOrigin = 1, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        botMetricsMetadata: {
                            destinationId: destinationId || "",
                            destinationEntryPoint: Number(destinationEntryPoint) || 0,
                            threadOrigin: Number(threadOrigin) || 1
                        }
                    }
                }
            }, options);
        },
        aiConversationContext: (jid, text, contextBytes, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        aiConversationContext: typeof contextBytes === 'string' ? Buffer.from(contextBytes) : contextBytes
                    }
                }
            }, options);
        },
        aiBotResponseId: (jid, text, botResponseId, options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        botResponseId: botResponseId || ""
                    }
                }
            }, options);
        },
        aiPersona: (jid, text, personaId, invokerJid = "", options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        personaId: personaId || "",
                        invokerJid: invokerJid || undefined
                    }
                }
            }, options);
        },
        aiDisclaimer: (jid, text, disclaimerText, timezone = "", options = {}) => {
            return conn.sendMessage(jid, {
                text,
                contextInfo: options.contextInfo,
                messageContextInfo: {
                    botMetadata: {
                        messageDisclaimerText: disclaimerText || "",
                        timezone: timezone || undefined
                    }
                }
            }, options);
        }
    };

    // --- 1. LIGHTWEIGHT & RESPONSIVE: Auto Optimizer ---
    conn.autoOptimize = () => { if (conn.store) { conn.store.chats.clear(); conn.store.messages = {}; } if (global.gc) global.gc(); };

    // --- 6. EASY TO USE: smsg helper ---
    conn.smsg = (m) => {
        if (!m) return m;
        Object.assign(m, MessageHelpers);
        if (m.key) { 
            m.id = m.key?.id; 
            m.isMe = m.key.fromMe; 
            m.chat = m.key.remoteJid; 
            m.isGroup = m.chat?.endsWith("@g.us"); 
            m.sender = jidNormalizedUser(m.isMe ? (conn.user?.id || conn.user?.jid) : (m.key.participant || m.chat)); 
        }
        
        let msg = m.message;
        if (msg) {
            if (msg.ephemeralMessage) msg = msg.ephemeralMessage.message;
            if (msg?.viewOnceMessage) msg = msg.viewOnceMessage.message;
            if (msg?.viewOnceMessageV2) msg = msg.viewOnceMessageV2.message;
            if (msg?.viewOnceMessageV2Extension) msg = msg.viewOnceMessageV2Extension.message;
            if (msg?.documentWithCaptionMessage) msg = msg.documentWithCaptionMessage.message;
            if (msg?.botForwardedMessage) msg = msg.botForwardedMessage.message;
            m.mtype = Object.keys(msg)[0];
            m.msg = msg[m.mtype];
        }

        m.text = msg ? (msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || msg.templateButtonReplyMessage?.selectedId || msg.buttonsResponseMessage?.selectedButtonId || msg.listResponseMessage?.singleSelectReply?.selectedRowId || "") : "";
        const prefix = /^[./!#]/.test(m.text) ? m.text.charAt(0) : ""; m.prefix = prefix; m.isCommand = !!prefix;
        const body = m.isCommand ? m.text.slice(1).trim() : m.text.trim();
        const args = body.split(/\s+/); m.command = args.shift()?.toLowerCase(); m.args = args; m.query = args.join(" ");
        
        Object.defineProperty(m, '_conn', {
            value: conn,
            enumerable: false,
            writable: true,
            configurable: true
        });
        return m;
    };

    global.smsg = conn.smsg;

    // ─── ALIAS: conn.msg.xxx → conn.xxx (akses langsung tanpa .msg) ───────────
    // AI Functions (sudah ada)
    conn.aiTable = conn.msg.aiTable; conn.aiCode = conn.msg.aiCode; conn.aiReels = conn.msg.aiReels; conn.aiGridImage = conn.msg.aiGridImage; conn.aiInlineImage = conn.msg.aiInlineImage; conn.aiDynamic = conn.msg.aiDynamic; conn.aiLatex = conn.msg.aiLatex; conn.aiMap = conn.msg.aiMap; conn.aiThinking = conn.msg.aiThinking; conn.aiFeedback = conn.msg.aiFeedback; conn.aiModel = conn.msg.aiModel; conn.aiPrompts = conn.msg.aiPrompts; conn.aiRichMessage = conn.msg.aiRichMessage;
    conn.aiMemory = conn.msg.aiMemory; conn.aiQuota = conn.msg.aiQuota; conn.aiImagineMetadata = conn.msg.aiImagineMetadata; conn.aiProgress = conn.msg.aiProgress; conn.aiMessageOrigin = conn.msg.aiMessageOrigin; conn.aiSources = conn.msg.aiSources; conn.productCarousel = conn.msg.productCarousel;
    conn.aiIncognito = conn.msg.aiIncognito; conn.aiRegenerate = conn.msg.aiRegenerate; conn.aiTransparency = conn.msg.aiTransparency; conn.aiAgeCollection = conn.msg.aiAgeCollection; conn.aiVerification = conn.msg.aiVerification; conn.aiUnifiedResponse = conn.msg.aiUnifiedResponse;
    conn.aiAvatar = conn.msg.aiAvatar; conn.aiLinkedAccounts = conn.msg.aiLinkedAccounts; conn.aiMemu = conn.msg.aiMemu; conn.aiPromotion = conn.msg.aiPromotion; conn.aiModeSelection = conn.msg.aiModeSelection;
    conn.aiSession = conn.msg.aiSession; conn.aiCapabilities = conn.msg.aiCapabilities; conn.aiRendering = conn.msg.aiRendering; conn.aiMetrics = conn.msg.aiMetrics;
    conn.aiConversationContext = conn.msg.aiConversationContext; conn.aiBotResponseId = conn.msg.aiBotResponseId; conn.aiPersona = conn.msg.aiPersona; conn.aiDisclaimer = conn.msg.aiDisclaimer;
    conn.sendStatusExternalShare = conn.msg.sendStatusExternalShare; conn.sendStatusAiCreated = conn.msg.sendStatusAiCreated; conn.sendStatusReshare = conn.msg.sendStatusReshare;

    // ─── Interactive / Native Flow Messaging ────────────────────────────────────
    // Semua fungsi ini sebelumnya hanya ada di conn.msg.xxx, sekarang bisa
    // dipanggil langsung sebagai sock.sendList(), sock.sendCarousel(), dll.
    conn.sendList = conn.msg.list;
    conn.sendCarousel = conn.msg.carousel;
    conn.sendInteractiveButtons = conn.msg.interactiveButtons;
    conn.sendNativeTable = conn.msg.nativeTable;
    conn.sendShopMessage = conn.msg.sendShopMessage;
    conn.sendCollectionMessage = conn.msg.sendCollectionMessage;
    conn.sendBotInvoke = conn.msg.sendBotInvoke;
    conn.sendBotTask = conn.msg.sendBotTask;
    conn.sendChannelForward = conn.msg.sendChannelForward;
    conn.sendBotForwardedMessage = conn.msg.sendBotForwardedMessage;
    conn.sendEventCoverImage = conn.msg.sendEventCoverImage;
    conn.sendGroupMentionedMessage = conn.msg.sendGroupMentionedMessage;
    conn.likeStatus = conn.msg.likeStatus;

    // ─── Payments, Invoices & Orders ────────────────────────────────────────────
    conn.sendPaymentRequest = conn.msg.sendPaymentRequest;
    conn.sendPaymentReceipt = conn.msg.sendPaymentReceipt;
    conn.sendPaymentInvite = conn.msg.sendPaymentInvite;
    conn.sendInvoice = conn.msg.sendInvoice;
    conn.sendOrder = conn.msg.sendOrder;

    // ─── Group & Contact ─────────────────────────────────────────────────────────
    conn.sendGroupInvite = conn.msg.sendGroupInvite;
    conn.sendContact = conn.msg.sendContact;
    conn.requestPhoneNumber = conn.msg.requestPhoneNumber;
    conn.sendPlaceholder = conn.msg.sendPlaceholder;

    // ─── Poll & Survey ───────────────────────────────────────────────────────────
    conn.sendPollV2 = conn.msg.sendPollV2;
    conn.sendPollV4 = conn.msg.sendPollV4;
    conn.sendPollResultSnapshot = conn.msg.sendPollResultSnapshot;
    conn.sendPollResultSnapshotV3 = conn.msg.sendPollResultSnapshotV3;
    conn.sendQuizPoll = conn.msg.sendQuizPoll;
    conn.sendImagePoll = conn.msg.sendImagePoll;
    conn.sendSurvey = conn.msg.sendSurvey;

    // ─── Media Specials ──────────────────────────────────────────────────────────
    conn.sendVideoNote = conn.msg.sendVideoNote;
    conn.sendLottieSticker = conn.msg.sendLottieSticker;
    conn.sendAiSticker = conn.msg.sendAiSticker;
    conn.sendSticker = conn.msg.sendSticker;
    conn.sendAlbum = conn.msg.sendAlbum;
    conn.sendStyledText = conn.msg.sendStyledText;

    // ─── Events & Calls ──────────────────────────────────────────────────────────
    conn.sendGroupEvent = conn.msg.sendGroupEvent;
    conn.scheduleCall = conn.msg.scheduleCall;
    conn.editScheduledCall = conn.msg.editScheduledCall;
    conn.sendCallLog = conn.msg.sendCallLog;
    conn.bcall = conn.msg.bcall;

    // ─── Newsletter ───────────────────────────────────────────────────────────────
    conn.sendNewsletterAdminInvite = conn.msg.sendNewsletterAdminInvite;
    conn.sendNewsletterFollowerInvite = conn.msg.sendNewsletterFollowerInvite;

    // ─── Status ───────────────────────────────────────────────────────────────────
    conn.sendStatusMusic = conn.msg.sendStatusMusic;
    conn.sendStatusCloseFriends = conn.msg.sendStatusCloseFriends;
    // ─────────────────────────────────────────────────────────────────────────────

    conn.react = (jid, emoji, key) => conn.sendMessage(jid, { react: { text: emoji, key: key } });
    conn.simulateTyping = async (jid, durationMs = 1000) => {
        if (typeof conn.sendPresenceUpdate === 'function') await conn.sendPresenceUpdate('composing', jid).catch(() => {});
        await new Promise(r => setTimeout(r, durationMs));
        if (typeof conn.sendPresenceUpdate === 'function') await conn.sendPresenceUpdate('paused', jid).catch(() => {});
    };
    conn.simulateRecording = async (jid, durationMs = 1500) => {
        if (typeof conn.sendPresenceUpdate === 'function') await conn.sendPresenceUpdate('recording', jid).catch(() => {});
        await new Promise(r => setTimeout(r, durationMs));
        if (typeof conn.sendPresenceUpdate === 'function') await conn.sendPresenceUpdate('paused', jid).catch(() => {});
    };
    conn.createEvent = conn.msg.createEvent; conn.scheduleCall = conn.msg.scheduleCall; conn.bcall = conn.msg.bcall; conn.sendSurvey = conn.msg.sendSurvey; conn.sendStickerPack = conn.msg.sendStickerPack; conn.sendInvoice = conn.msg.sendInvoice; conn.sendOrder = conn.msg.sendOrder; conn.sendComment = conn.msg.sendComment; conn.sendPollResult = conn.msg.sendPollResult; conn.sendProduct = conn.msg.sendProduct; conn.sendCatalog = conn.msg.sendCatalog; conn.sendProductList = conn.msg.sendProductList; conn.sendLiveLocation = conn.msg.sendLiveLocation; conn.replyQuestion = conn.msg.replyQuestion; conn.quoteStatus = conn.msg.quoteStatus; conn.interactStatusSticker = conn.msg.interactStatusSticker; conn.pinMessage = conn.msg.pinMessage; conn.keepMessage = conn.msg.keepMessage; conn.sendStatusQuestion = conn.msg.sendStatusQuestion;
    conn.sendCallLog = conn.msg.sendCallLog; conn.sendHistoryNotice = conn.msg.sendHistoryNotice; conn.sendChatBundle = conn.msg.sendChatBundle; conn.sendEncReaction = conn.msg.sendEncReaction; conn.syncStickers = conn.msg.syncStickers; conn.requestResend = conn.msg.requestResend; conn.sendPaymentInvite = conn.msg.sendPaymentInvite; conn.sendPollV5 = conn.msg.sendPollV5; conn.productCarousel = conn.msg.productCarousel;
    conn.sendVideoNote = conn.msg.sendVideoNote; conn.sendImagePoll = conn.msg.sendImagePoll; conn.editScheduledCall = conn.msg.editScheduledCall; conn.sendAIReminder = conn.msg.sendAIReminder; conn.sendLottieSticker = conn.msg.sendLottieSticker; conn.sendAiSticker = conn.msg.sendAiSticker;
    conn.sendBotForwardedMessage = conn.msg.sendBotForwardedMessage;
    conn.sendEventCoverImage = conn.msg.sendEventCoverImage;
    conn.sendGroupMentionedMessage = conn.msg.sendGroupMentionedMessage;
    conn.sendGroupEvent = conn.msg.sendGroupEvent; conn.sendAlbum = conn.msg.sendAlbum;
    conn.sendQuizPoll = conn.msg.sendQuizPoll; conn.sendPollResultSnapshot = conn.msg.sendPollResultSnapshot; conn.sendNewsletterAdminInvite = conn.msg.sendNewsletterAdminInvite; conn.sendStatusMusic = conn.msg.sendStatusMusic; conn.sendStatusWearable = conn.msg.sendStatusWearable; conn.sendStatusCloseFriends = conn.msg.sendStatusCloseFriends;
    conn.sendStatusNotification = conn.msg.sendStatusNotification; conn.sendStatusMention = conn.msg.sendStatusMention; conn.sendStatusStickerInteraction = conn.msg.sendStatusStickerInteraction; conn.sendStatusQuestionAnswer = conn.msg.sendStatusQuestionAnswer; conn.sendStatusQuotedMessage = conn.msg.sendStatusQuotedMessage;
    conn.unpinMessage = conn.msg.unpinMessage;
    conn.sendNewsletterFollowerInvite = conn.msg.sendNewsletterFollowerInvite;
    conn.sendContact = conn.msg.sendContact;
    conn.sendContactsArray = conn.msg.sendContactsArray;
    conn.sendLocation = conn.msg.sendLocation;
    
    // Interactive & Native flow aliases
    conn.sendList = conn.msg.list;
    conn.sendCarousel = conn.msg.carousel;
    conn.carousel = conn.msg.carousel;
    conn.sendButtons = conn.msg.buttons;
    conn.buttons = conn.msg.buttons;
    conn.sendInteractiveButtons = conn.msg.interactiveButtons;
    conn.interactiveButtons = conn.msg.interactiveButtons;
    conn.sendNativeTable = conn.msg.nativeTable;
    conn.nativeTable = conn.msg.nativeTable;
    conn.sendBCall = conn.msg.bcall;

    // Payment & Group invite aliases (restored)
    conn.sendPaymentRequest = conn.msg.sendPaymentRequest;
    conn.sendPaymentReceipt = conn.msg.sendPaymentReceipt;
    conn.declinePaymentRequest = conn.msg.declinePaymentRequest;
    conn.cancelPaymentRequest = conn.msg.cancelPaymentRequest;
    conn.sendGroupInvite = conn.msg.sendGroupInvite;
    conn.requestPhoneNumber = conn.msg.requestPhoneNumber;
    conn.sendPlaceholder = conn.msg.sendPlaceholder;

    // New aliases
    conn.sendQuestion = conn.msg.sendQuestion;
    conn.sendQuestionReply = conn.msg.sendQuestionReply;
    conn.sendEncEventResponse = conn.msg.sendEncEventResponse;
    conn.sendEncComment = conn.msg.sendEncComment;
    conn.sendSecretEncrypted = conn.msg.sendSecretEncrypted;
    conn.sendPollV4 = conn.msg.sendPollV4;
    conn.sendPollResultSnapshotV3 = conn.msg.sendPollResultSnapshotV3;
    conn.sendStatusAddYours = conn.msg.sendStatusAddYours;
    conn.sendStatusGroupStatus = conn.msg.sendStatusGroupStatus;
    conn.sendStatusGroupStatusV2 = conn.msg.sendStatusGroupStatusV2;
    conn.sendStatusGroupMention = conn.msg.sendStatusGroupMention;
    conn.sendAssociatedChild = conn.msg.sendAssociatedChild;
    conn.sendMediaWithAnnotations = conn.msg.sendMediaWithAnnotations;
    conn.sendLimitSharing = conn.msg.sendLimitSharing;
    conn.sendPollV2 = conn.msg.sendPollV2;
    conn.sendPollV3 = conn.msg.sendPollV3;
    conn.setDisappearingMode = conn.msg.setDisappearingMode;
    conn.sendStyledText = conn.msg.sendStyledText;
    conn.editMessage = conn.msg.editMessage;
    conn.setStatusPrivacy = conn.msg.setStatusPrivacy;
    conn.muteStatus = conn.msg.muteStatus;
    conn.setFavorite = conn.msg.setFavorite;
    conn.lockChat = conn.msg.lockChat;
    conn.editChatNote = conn.msg.editChatNote;
    conn.setLocale = conn.msg.setLocale;
    conn.setUnarchiveChats = conn.msg.setUnarchiveChats;
    conn.setTimeFormat = conn.msg.setTimeFormat;
    conn.sendBotInvoke = conn.msg.sendBotInvoke;
    conn.sendBotTask = conn.msg.sendBotTask;
    conn.sendChannelForward = conn.msg.sendChannelForward;
    
    // Chat List & Status Likes Convenience
    conn.pinChat = (jid, pin = true) => conn.chatModify({ pin }, jid);
    conn.archiveChat = (jid, archive = true) => conn.chatModify({ archive }, jid);
    conn.muteChat = (jid, muteDuration = 8 * 3600 * 1000) => conn.chatModify({ mute: muteDuration }, jid);
    conn.unmuteChat = (jid) => conn.chatModify({ mute: null }, jid);
    conn.markChatAsRead = (jid, read = true) => conn.chatModify({ markRead: read }, jid);
    conn.likeStatus = conn.msg.likeStatus;
    conn.sendShopMessage = conn.msg.sendShopMessage;
    conn.sendCollectionMessage = conn.msg.sendCollectionMessage;

    const commands = new Map();
    conn.onCommand = (cmd, callback) => {
        commands.set(cmd.toLowerCase(), callback);
    };
    conn.getGroupAdmins = async (jid) => { try { const metadata = await conn.groupMetadata(jid); return metadata.participants.filter(p => p.admin).map(p => p.id); } catch (err) { return []; } };
    conn.isAdmin = async (jid, user) => { const admins = await conn.getGroupAdmins(jid); return admins.includes(jidNormalizedUser(user)); };
    conn.autoRead = false;
    conn.antiCall = false;
    conn.autoTyping = false;
    conn.autoRecord = false;
    
    conn.ev.on('messages.upsert', async ({ messages, type }) => {
        lastPulse = Date.now();
        if (type !== 'notify' && type !== 'append') return;
        for (const m of messages) {
            // Cache messages for anti-delete
            if (m.message) {
                const key = `${m.key.remoteJid}:${m.key.id}`;
                messageCache.set(key, m);
                if (messageCache.size > CACHE_LIMIT) {
                    const firstKey = messageCache.keys().next().value;
                    messageCache.delete(firstKey);
                }
            }
            // Only process new/real-time messages for auto-read and command execution
            if (type === 'notify') {
                // Auto read if enabled
                if (conn.autoRead) {
                    conn.readMessages([m.key]).catch(() => {});
                }
                // Centralized command dispatcher
                const s = conn.smsg(m);
                if (s.isCommand && commands.has(s.command)) {
                    // Run command asynchronously to prevent blocking the message processing loop
                    commands.get(s.command)(s).catch(err => {
                        conn.logger.error({ err, command: s.command }, "Error executing command");
                    });
                }
            }
        }
    });

    conn.ev.on('call', async (calls) => {
        if (conn.antiCall) {
            for (const call of calls) {
                if (call.status === 'offer') {
                    await conn.rejectCall(call.id, call.from);
                    await conn.sendMessage(call.from, { text: `Maaf, saya tidak menerima panggilan.` });
                }
            }
        }
    });

    conn.newsletter = {
        create: (name, description) => conn.newsletterCreate(name, description), follow: (jid) => conn.newsletterFollow(jid), unfollow: (jid) => conn.newsletterUnfollow(jid), mute: (jid) => conn.newsletterMute(jid), unmute: (jid) => conn.newsletterUnmute(jid), update: (jid, name, description) => conn.newsletterUpdateMetadata(jid, { name, description }), getInfo: (jid) => conn.getNewsletterInfo(jid),
        inviteAdmin: (jid, userJid) => conn.sendMessage(jid, { newsletterAdminInviteMessage: { newsletterJid: jid, newsletterName: "Admin Invite", inviteExpiration: Math.floor(Date.now() / 1000) + (86400 * 7) } }, { mentions: [userJid] }),
        inviteFollower: (jid, name, thumb, caption = "") => conn.sendMessage(jid, { newsletterFollowerInviteMessageV2: { newsletterJid: jid, newsletterName: name, jpegThumbnail: thumb, caption: caption } })
    };

    conn.ev.on('messages.update', (updates) => {
        for (const update of updates) {
            if (update.update.messageStubType === 1 || update.update.protocolMessage?.type === 0 || update.update.message?.protocolMessage?.type === 0) {
                const jid = update.key.remoteJid;
                const id = update.key.id;
                const original = messageCache.get(`${jid}:${id}`);
                if (original) {
                    deletedMessages.set(`${jid}:${id}`, original);
                    if (deletedMessages.size > CACHE_LIMIT) {
                        const firstKey = deletedMessages.keys().next().value;
                        deletedMessages.delete(firstKey);
                    }
                    conn.ev.emit('message.delete', { jid, id, message: original });
                }
            }
        }
    });

    let lastPulse = Date.now();
    if (conn.ws && typeof conn.ws.on === 'function') {
        conn.ws.on('message', () => {
            lastPulse = Date.now();
        });
    }
    const medicInterval = setInterval(() => { 
        const diff = Date.now() - lastPulse; 
        if (diff > 45000 && conn.ws?.isOpen) {
            conn.logger.warn({ diff }, "Medic: connection silent for 45s, closing socket");
            conn.ws.close(); 
        }
    }, 15000);
    const webhookUrl = process.env.WEBHOOK_URL || conn.webhookUrl || conn.config.webhookUrl;
    conn.ev.on('connection.update', (update) => { if (webhookUrl) forwardToWebhook(webhookUrl, { event: 'connection.update', data: update }, conn.logger); const { connection } = update; if (connection === 'close') clearInterval(medicInterval); });

    return conn;
};
