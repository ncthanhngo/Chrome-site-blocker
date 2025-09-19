// popup.js
const siteInput = document.getElementById('siteInput');
const addBtn = document.getElementById('addBtn');
const sitesList = document.getElementById('sitesList');
const enableToggle = document.getElementById('enableToggle');

const whitelistInput = document.getElementById('whitelistInput');
const addWhitelistBtn = document.getElementById('addWhitelistBtn');
const whitelistList = document.getElementById('whitelistList');

const startHour = document.getElementById('startHour');
const startMinute = document.getElementById('startMinute');
const endHour = document.getElementById('endHour');
const endMinute = document.getElementById('endMinute');
const saveScheduleBtn = document.getElementById('saveScheduleBtn');

function normalizeDomain(raw) {
  if (!raw) return '';
  raw = raw.trim().toLowerCase();
  raw = raw.replace(/^https?:\/\//, '');
  raw = raw.replace(/^www\./, '');
  const parts = raw.split(/[\/\?#]/);
  return parts[0];
}

function renderList(container, list, storageKey) {
  container.innerHTML = '';
  list.forEach((domain, idx) => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = domain;
    const removeBtn = document.createElement('button');
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', async () => {
      list.splice(idx, 1);
      await saveAndUpdate(storageKey, list);
      init(); // refresh
    });
    li.appendChild(span);
    li.appendChild(removeBtn);
    container.appendChild(li);
  });
}

async function saveAndUpdate(key, value) {
  const data = await chrome.storage.sync.get(['blockedSites','whitelistSites','enabled','schedule']);
  data[key] = value;
  await chrome.storage.sync.set(data);
  chrome.runtime.sendMessage({ type: 'updateRules', ...data });
}

addBtn.addEventListener('click', async () => {
  const domain = normalizeDomain(siteInput.value);
  if (!domain) return;
  const { blockedSites = [] } = await chrome.storage.sync.get('blockedSites');
  if (!blockedSites.includes(domain)) blockedSites.push(domain);
  siteInput.value = '';
  await saveAndUpdate('blockedSites', blockedSites);
  init();
});

addWhitelistBtn.addEventListener('click', async () => {
  const domain = normalizeDomain(whitelistInput.value);
  if (!domain) return;
  const { whitelistSites = [] } = await chrome.storage.sync.get('whitelistSites');
  if (!whitelistSites.includes(domain)) whitelistSites.push(domain);
  whitelistInput.value = '';
  await saveAndUpdate('whitelistSites', whitelistSites);
  init();
});

enableToggle.addEventListener('change', async () => {
  const { enabled } = await chrome.storage.sync.get('enabled');
  await saveAndUpdate('enabled', enableToggle.checked);
});

saveScheduleBtn.addEventListener('click', async () => {
  const schedule = {
    startHour: parseInt(startHour.value) || 0,
    startMinute: parseInt(startMinute.value) || 0,
    endHour: parseInt(endHour.value) || 23,
    endMinute: parseInt(endMinute.value) || 59
  };
  await saveAndUpdate('schedule', schedule);
});

async function init() {
  const { blockedSites = [], whitelistSites = [], enabled = true, schedule = null } = await chrome.storage.sync.get(['blockedSites','whitelistSites','enabled','schedule']);
  renderList(sitesList, blockedSites, 'blockedSites');
  renderList(whitelistList, whitelistSites, 'whitelistSites');
  enableToggle.checked = enabled;
  if (schedule) {
    startHour.value = schedule.startHour;
    startMinute.value = schedule.startMinute;
    endHour.value = schedule.endHour;
    endMinute.value = schedule.endMinute;
  }
}

init();
