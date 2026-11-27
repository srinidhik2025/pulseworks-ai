export const defaultWorkspaceSettings = {
  workspaceName: 'PulseWorks HQ',
  memberName: 'Srinidhi K',
  dailyDigest: true,
};

const storageKey = 'pulseworks.settings';

export function loadWorkspaceSettings() {
  const storedSettings = window.localStorage.getItem(storageKey);
  if (storedSettings === null) return { ...defaultWorkspaceSettings };

  const settings = JSON.parse(storedSettings);
  if (
    !settings
    || typeof settings.workspaceName !== 'string'
    || typeof settings.memberName !== 'string'
    || typeof settings.dailyDigest !== 'boolean'
  ) {
    throw new Error('Saved workspace settings have an unexpected format.');
  }

  return settings;
}

export function saveWorkspaceSettings(settings) {
  const workspaceName = settings.workspaceName.trim();
  const memberName = settings.memberName.trim();
  if (!workspaceName || !memberName) {
    throw new Error('Workspace and display names are required.');
  }

  const savedSettings = {
    workspaceName: workspaceName.slice(0, 60),
    memberName: memberName.slice(0, 40),
    dailyDigest: Boolean(settings.dailyDigest),
  };
  window.localStorage.setItem(storageKey, JSON.stringify(savedSettings));
  return savedSettings;
}
