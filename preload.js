const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    saveFile: (filename, content, fileType) => {
        return ipcRenderer.invoke('save-file', filename, content, fileType);
    },
    saveApiKey: (apiKey) => {
        return ipcRenderer.invoke('save-api-key', apiKey);
    },
    loadApiKey: () => {
        return ipcRenderer.invoke('load-api-key');
    },
    clearApiKey: () => {
        return ipcRenderer.invoke('clear-api-key');
    },
    saveSearchHistory: (query) => {
        return ipcRenderer.invoke('save-search-history', query);
    },
    loadSearchHistory: () => {
        return ipcRenderer.invoke('load-search-history');
    },
    clearSearchHistory: () => {
        return ipcRenderer.invoke('clear-search-history');
    },
    saveDefaultFolder: (folderPath) => {
        return ipcRenderer.invoke('save-default-folder', folderPath);
    },
    loadDefaultFolder: () => {
        return ipcRenderer.invoke('load-default-folder');
    },
    selectFolder: () => {
        return ipcRenderer.invoke('select-folder');
    },
    saveVideos: (videos) => {
        return ipcRenderer.invoke('save-videos', videos);
    },
    loadSavedVideos: () => {
        return ipcRenderer.invoke('load-saved-videos');
    },
    saveFavoriteChannels: (channels) => {
        return ipcRenderer.invoke('save-favorite-channels', channels);
    },
    loadFavoriteChannels: () => {
        return ipcRenderer.invoke('load-favorite-channels');
    },
    deleteSavedVideos: (videoIds) => {
        return ipcRenderer.invoke('delete-saved-videos', videoIds);
    },
    deleteFavoriteChannels: (channels) => {
        return ipcRenderer.invoke('delete-favorite-channels', channels);
    },
    downloadMp4: (videoId, title, savePath) => {
        return ipcRenderer.invoke('download-mp4', videoId, title, savePath);
    },
    savePassword: (password) => {
        return ipcRenderer.invoke('save-password', password);
    },
    loadPassword: () => {
        return ipcRenderer.invoke('load-password');
    },
    callClaudeAPI: (apiKey, prompt) => {
        return ipcRenderer.invoke('call-claude-api', apiKey, prompt);
    },
    copyToClipboard: (text) => ipcRenderer.invoke('copy-to-clipboard', text),
    
    callClaudeAPIWithImage: (apiKey, prompt, base64Image, mediaType) => {
        return ipcRenderer.invoke('call-claude-api-with-image', apiKey, prompt, base64Image, mediaType);
    },
    saveClaudeApiKey: (apiKey) => {
        return ipcRenderer.invoke('save-claude-api-key', apiKey);
    },
    loadClaudeApiKey: () => {
        return ipcRenderer.invoke('load-claude-api-key');
    },
    getYoutubeTranscript: (videoId, apiKey) => {
        return ipcRenderer.invoke('get-youtube-transcript', videoId, apiKey);
    },
    getYoutubeTranscript: (videoId, apiKey) => {
        return ipcRenderer.invoke('get-youtube-transcript', videoId, apiKey);
    },
    saveFirstRunDate: () => {
        return ipcRenderer.invoke('save-first-run-date');
    },
    loadFirstRunDate: () => {
        return ipcRenderer.invoke('load-first-run-date');
    },
    saveLicenseKey: (licenseKey) => {
        return ipcRenderer.invoke('save-license-key', licenseKey);
    },
    checkLicense: () => {
        return ipcRenderer.invoke('check-license');
    },
    getMachineId: () => {
        return ipcRenderer.invoke('get-machine-id');
    },
    saveMachineId: (machineId) => {
        return ipcRenderer.invoke('save-machine-id', machineId);
    },
    checkMachineId: () => {
        return ipcRenderer.invoke('check-machine-id');
    }   
});
