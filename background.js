// background.js
const RULE_ID_START = 1;

async function updateBlockingRules(blockedSites = [], whitelistSites = [], enabled = true, schedule = null) {
  try {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const existingIds = existing.map(r => r.id);
    if (existingIds.length) {
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: existingIds });
    }

    if (!enabled || blockedSites.length === 0) return;

    // Check lịch chặn (nếu có)
    if (schedule) {
      const now = new Date();
      const start = new Date();
      const end = new Date();
      start.setHours(schedule.startHour, schedule.startMinute || 0, 0, 0);
      end.setHours(schedule.endHour, schedule.endMinute || 0, 0, 0);
      if (now < start || now > end) {
        return; // ngoài giờ chặn thì không áp dụng rules
      }
    }

    const rules = blockedSites.filter(domain => !whitelistSites.includes(domain)).map((domain, idx) => {
      const id = RULE_ID_START + idx;
      const urlFilter = `||${domain}^`;
      return {
        id,
        priority: 1,
        action: { type: 'block' },
        condition: {
          urlFilter,
          resourceTypes: ['main_frame']
        }
      };
    });

    if (rules.length) {
      await chrome.declarativeNetRequest.updateDynamicRules({ addRules: rules });
    }
  } catch (err) {
    console.error('updateBlockingRules error', err);
  }
}

async function loadSettingsAndApply() {
  const { blockedSites = [], whitelistSites = [], enabled = true, schedule = null } =
    await chrome.storage.sync.get(['blockedSites', 'whitelistSites', 'enabled', 'schedule']);
  updateBlockingRules(blockedSites, whitelistSites, enabled, schedule);
}

chrome.runtime.onStartup.addListener(loadSettingsAndApply);
chrome.runtime.onInstalled.addListener(loadSettingsAndApply);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'updateRules') {
    updateBlockingRules(msg.blockedSites || [], msg.whitelistSites || [], msg.enabled, msg.schedule || null);
    sendResponse({ ok: true });
  }
  return true;
});
