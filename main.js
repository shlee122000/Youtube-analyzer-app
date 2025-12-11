const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const ytdlp = require('yt-dlp-exec');

// 설정 파일 경로
const configPath = path.join(app.getPath('userData'), 'config.json');

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });   
    mainWindow.loadFile('index.html');
    
    // 개발자 도구 자동 열기 (개발 모드)
    //mainWindow.webContents.openDevTools();
}

// 파일 저장 기능
ipcMain.handle('save-file', async (event, filename, content, fileType) => {
    // 기본 저장 폴더 확인
    let defaultPath = filename;
    
    if (fs.existsSync(configPath)) {
        const data = fs.readFileSync(configPath, 'utf-8');
        const config = JSON.parse(data);
        if (config.defaultFolder) {
            defaultPath = path.join(config.defaultFolder, filename);
        }
    }
    
    const { filePath } = await dialog.showSaveDialog({
        defaultPath: defaultPath,
        filters: [
            { name: fileType === 'csv' ? 'CSV Files' : 'Excel Files', 
              extensions: [fileType === 'csv' ? 'csv' : 'xls'] }
        ]
    });

    if (filePath) {
        fs.writeFileSync(filePath, content, 'utf-8');
        return { success: true, path: filePath };
    }
    return { success: false };
});

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// API 키 저장
ipcMain.handle('save-api-key', async (event, apiKey) => {
    try {
        const config = { apiKey: apiKey };
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// API 키 불러오기
ipcMain.handle('load-api-key', async () => {
    try {
        if (fs.existsSync(configPath)) {
            const data = fs.readFileSync(configPath, 'utf-8');
            const config = JSON.parse(data);
            return { success: true, apiKey: config.apiKey || '' };
        }
        return { success: true, apiKey: '' };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// API 키 삭제
ipcMain.handle('clear-api-key', async () => {
    try {
        if (fs.existsSync(configPath)) {
            fs.unlinkSync(configPath);
        }
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 검색 히스토리 저장
ipcMain.handle('save-search-history', async (event, query) => {
    try {
        const historyPath = path.join(app.getPath('userData'), 'search-history.json');
        let history = [];
        
        // 기존 히스토리 불러오기
        if (fs.existsSync(historyPath)) {
            const data = fs.readFileSync(historyPath, 'utf-8');
            history = JSON.parse(data);
        }
        
        // 중복 제거
        history = history.filter(item => item !== query);
        
        // 맨 앞에 추가
        history.unshift(query);
        
        // 최대 20개만 유지
        history = history.slice(0, 20);
        
        // 저장
        fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 검색 히스토리 불러오기
ipcMain.handle('load-search-history', async () => {
    try {
        const historyPath = path.join(app.getPath('userData'), 'search-history.json');
        if (fs.existsSync(historyPath)) {
            const data = fs.readFileSync(historyPath, 'utf-8');
            const history = JSON.parse(data);
            return { success: true, history: history };
        }
        return { success: true, history: [] };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 검색 히스토리 삭제
ipcMain.handle('clear-search-history', async () => {
    try {
        const historyPath = path.join(app.getPath('userData'), 'search-history.json');
        if (fs.existsSync(historyPath)) {
            fs.unlinkSync(historyPath);
        }
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 기본 저장 폴더 설정
ipcMain.handle('save-default-folder', async (event, folderPath) => {
    try {
        if (fs.existsSync(configPath)) {
            const data = fs.readFileSync(configPath, 'utf-8');
            const config = JSON.parse(data);
            config.defaultFolder = folderPath;
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
        } else {
            const config = { defaultFolder: folderPath };
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
        }
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 기본 저장 폴더 불러오기
ipcMain.handle('load-default-folder', async () => {
    try {
        if (fs.existsSync(configPath)) {
            const data = fs.readFileSync(configPath, 'utf-8');
            const config = JSON.parse(data);
            return { success: true, folderPath: config.defaultFolder || '' };
        }
        return { success: true, folderPath: '' };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 폴더 선택 다이얼로그
ipcMain.handle('select-folder', async () => {
    const { filePaths } = await dialog.showOpenDialog({
        properties: ['openDirectory']
    });
    
    if (filePaths && filePaths.length > 0) {
        return { success: true, folderPath: filePaths[0] };
    }
    return { success: false };
});

// 영상 보관함 저장
ipcMain.handle('save-videos', async (event, videos) => {
    try {
        const savedVideosPath = path.join(app.getPath('userData'), 'saved-videos.json');
        let savedVideos = [];
        
        // 기존 보관함 불러오기
        if (fs.existsSync(savedVideosPath)) {
            const data = fs.readFileSync(savedVideosPath, 'utf-8');
            savedVideos = JSON.parse(data);
        }
        
        // 새 영상 추가 (중복 제거)
        videos.forEach(video => {
            const exists = savedVideos.find(v => v.id === video.id);
            if (!exists) {
                savedVideos.push({
                    ...video,
                    savedAt: new Date().toISOString()
                });
            }
        });
        
        // 저장
        fs.writeFileSync(savedVideosPath, JSON.stringify(savedVideos, null, 2));
        return { success: true, count: videos.length };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 영상 보관함 불러오기
ipcMain.handle('load-saved-videos', async () => {
    try {
        const savedVideosPath = path.join(app.getPath('userData'), 'saved-videos.json');
        if (fs.existsSync(savedVideosPath)) {
            const data = fs.readFileSync(savedVideosPath, 'utf-8');
            const videos = JSON.parse(data);
            return { success: true, videos: videos };
        }
        return { success: true, videos: [] };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 채널 즐겨찾기 저장
ipcMain.handle('save-favorite-channels', async (event, channels) => {
    try {
        const favChannelsPath = path.join(app.getPath('userData'), 'favorite-channels.json');
        let favoriteChannels = [];
        
        // 기존 즐겨찾기 불러오기
        if (fs.existsSync(favChannelsPath)) {
            const data = fs.readFileSync(favChannelsPath, 'utf-8');
            favoriteChannels = JSON.parse(data);
        }
        
        // 새 채널 추가 (중복 제거)
        channels.forEach(channel => {
            if (!favoriteChannels.includes(channel)) {
                favoriteChannels.push(channel);
            }
        });
        
        // 저장
        fs.writeFileSync(favChannelsPath, JSON.stringify(favoriteChannels, null, 2));
        return { success: true, count: channels.length };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 채널 즐겨찾기 불러오기
ipcMain.handle('load-favorite-channels', async () => {
    try {
        const favChannelsPath = path.join(app.getPath('userData'), 'favorite-channels.json');
        if (fs.existsSync(favChannelsPath)) {
            const data = fs.readFileSync(favChannelsPath, 'utf-8');
            const channels = JSON.parse(data);
            return { success: true, channels: channels };
        }
        return { success: true, channels: [] };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 영상 보관함에서 삭제
ipcMain.handle('delete-saved-videos', async (event, videoIds) => {
    try {
        const savedVideosPath = path.join(app.getPath('userData'), 'saved-videos.json');
        
        if (fs.existsSync(savedVideosPath)) {
            const data = fs.readFileSync(savedVideosPath, 'utf-8');
            let savedVideos = JSON.parse(data);
            
            // 선택된 영상 제거
            savedVideos = savedVideos.filter(v => !videoIds.includes(v.id));
            
            // 저장
            fs.writeFileSync(savedVideosPath, JSON.stringify(savedVideos, null, 2));
            return { success: true, count: videoIds.length };
        }
        return { success: true, count: 0 };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 채널 즐겨찾기에서 삭제
ipcMain.handle('delete-favorite-channels', async (event, channels) => {
    try {
        const favChannelsPath = path.join(app.getPath('userData'), 'favorite-channels.json');
        
        if (fs.existsSync(favChannelsPath)) {
            const data = fs.readFileSync(favChannelsPath, 'utf-8');
            let favoriteChannels = JSON.parse(data);
            
            // 선택된 채널 제거
            favoriteChannels = favoriteChannels.filter(c => !channels.includes(c));
            
            // 저장
            fs.writeFileSync(favChannelsPath, JSON.stringify(favoriteChannels, null, 2));
            return { success: true, count: channels.length };
        }
        return { success: true, count: 0 };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 비밀번호 저장
ipcMain.handle('save-password', async (event, password) => {
    try {
        const passwordPath = path.join(app.getPath('userData'), 'password.json');
        fs.writeFileSync(passwordPath, JSON.stringify({ password: password }));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Claude API 키 저장
ipcMain.handle('save-claude-api-key', async (event, apiKey) => {
    try {
        const claudeKeyPath = path.join(app.getPath('userData'), 'claude-key.json');
        fs.writeFileSync(claudeKeyPath, JSON.stringify({ apiKey: apiKey }));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});



// YouTube 자막 가져오기 (디버그 강화)
ipcMain.handle('get-youtube-transcript', async (event, videoId, apiKey) => {
    console.log('📞 자막 요청:', videoId);
    
    try {
        const fetch = require('node-fetch');
        
        // 방법 1: youtube-transcript 시도
        const { YoutubeTranscript } = require('youtube-transcript');
        
        try {
            console.log('🔄 방법 1: youtube-transcript 시도...');
            const transcriptList = await YoutubeTranscript.fetchTranscript(videoId, {
                lang: 'ko'
            });
            
            if (transcriptList && transcriptList.length > 0) {
                console.log('✅ 자막 가져오기 성공:', transcriptList.length, '개 세그먼트');
                
                const captionText = transcriptList.map(item => item.text).join(' ');
                
                const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${apiKey}`;
                const response = await fetch(url);
                const data = await response.json();
                const title = data.items?.[0]?.snippet?.title || '제목 없음';
                
                return {
                    success: true,
                    transcript: `제목: ${title}\n\n자막:\n${captionText}`,
                    type: 'caption'
                };
            } else {
                console.log('⚠️ 자막 0개 반환');
                throw new Error('자막 없음');
            }
        } catch (transcriptError) {
            console.log('⚠️ 방법 1 실패:', transcriptError.message);
            
            // 방법 2: ytdl-core로 자막 URL 가져오기
            try {
                console.log('🔄 방법 2: ytdl-core 시도...');
                const ytdl = require('@distube/ytdl-core');
                const info = await ytdl.getInfo(`https://www.youtube.com/watch?v=${videoId}`);
                
                const captionTracks = info.player_response?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
                
                if (captionTracks && captionTracks.length > 0) {
                    const caption = captionTracks.find(track => track.languageCode === 'ko') || captionTracks[0];
                    
                    // JSON3 형식으로 자막 가져오기
                    let captionUrl = caption.baseUrl;
                    if (!captionUrl.includes('&fmt=')) {
                        captionUrl += '&fmt=json3';
                    }
                    
                    console.log('📥 자막 URL:', captionUrl);
                    
                    const captionResponse = await fetch(captionUrl);
                    const captionData = await captionResponse.text();
                    
                    console.log('📄 응답 길이:', captionData.length);
                    console.log('📄 응답 시작 (500자):', captionData.substring(0, 500));
                    
                    let captionText = '';
                    
                    // JSON 파싱 시도
                    try {
                        const jsonData = JSON.parse(captionData);
                        console.log('✅ JSON 파싱 성공');
                        console.log('📋 JSON 키:', Object.keys(jsonData));
                        
                        if (jsonData.events) {
                            console.log('✅ events 발견:', jsonData.events.length, '개');
                            captionText = jsonData.events
                                .filter(event => event.segs)
                                .map(event => event.segs.map(seg => seg.utf8).join(''))
                                .join(' ')
                                .replace(/\n/g, ' ')
                                .trim();
                            
                            console.log('✅ 추출된 자막 길이:', captionText.length);
                        } else {
                            console.log('⚠️ events 없음');
                        }
                    } catch (jsonError) {
                        console.log('⚠️ JSON 파싱 실패:', jsonError.message);
                        
                        // XML 파싱 시도
                        const xml2js = require('xml2js');
                        const parser = new xml2js.Parser({ explicitArray: false });
                        
                        try {
                            const result = await parser.parseStringPromise(captionData);
                            console.log('✅ XML 파싱 성공');
                            console.log('📋 XML 키:', Object.keys(result));
                            
                            if (result && result.transcript && result.transcript.text) {
                                const texts = Array.isArray(result.transcript.text) 
                                    ? result.transcript.text 
                                    : [result.transcript.text];
                                
                                captionText = texts.map(item => {
                                    if (typeof item === 'string') return item;
                                    if (item && item._) return item._;
                                    return '';
                                }).filter(t => t).join(' ');
                                
                                console.log('✅ 추출된 자막 길이:', captionText.length);
                            }
                        } catch (xmlError) {
                            console.log('⚠️ XML 파싱 실패:', xmlError.message);
                        }
                    }
                    
                    if (captionText && captionText.length > 0) {
                        console.log('✅ 자막 추출 성공 (방법 2):', captionText.length, '자');
                        
                        return {
                            success: true,
                            transcript: `제목: ${info.videoDetails.title}\n\n자막:\n${captionText}`,
                            type: 'caption'
                        };
                    } else {
                        throw new Error('자막 텍스트 추출 실패');
                    }
                } else {
                    throw new Error('자막 트랙 없음');
                }
            } catch (ytdlError) {
                console.log('⚠️ 방법 2 실패:', ytdlError.message);
                
                // 방법 3: 설명 사용
                console.log('🔄 방법 3: 설명 사용');
                const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${apiKey}`;
                const response = await fetch(url);
                const data = await response.json();
                
                if (!data.items || data.items.length === 0) {
                    throw new Error('영상을 찾을 수 없습니다');
                }
                
                const video = data.items[0];
                const title = video.snippet.title;
                const description = video.snippet.description || '';
                
                return {
                    success: true,
                    transcript: `제목: ${title}\n\n설명:\n${description}`,
                    type: 'description'
                };
            }
        }
    } catch (error) {
        console.error('❌ 최종 오류:', error);
        return { success: false, error: error.message };
    }
});





// Claude API 키 불러오기
ipcMain.handle('load-claude-api-key', async () => {
    try {
        const claudeKeyPath = path.join(app.getPath('userData'), 'claude-key.json');
        if (fs.existsSync(claudeKeyPath)) {
            const data = fs.readFileSync(claudeKeyPath, 'utf-8');
            const config = JSON.parse(data);
            return { success: true, apiKey: config.apiKey || '' };
        }
        return { success: true, apiKey: '' };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 비밀번호 불러오기
ipcMain.handle('load-password', async () => {
    try {
        const passwordPath = path.join(app.getPath('userData'), 'password.json');
        if (fs.existsSync(passwordPath)) {
            const data = fs.readFileSync(passwordPath, 'utf-8');
            const config = JSON.parse(data);
            return { success: true, password: config.password || '' };
        }
        return { success: true, password: '' };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Claude API 호출
ipcMain.handle('call-claude-api', async (event, apiKey, prompt) => {
    try {
        const fetch = require('node-fetch');
        
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 2048,
                messages: [{
                    role: 'user',
                    content: prompt
                }]
            })
        });
        
        const data = await response.json();
        
        if (data.error) {
            return { success: false, error: data.error.message };
        }
        
        return { success: true, content: data.content[0].text };
    } catch (error) {
        return { success: false, error: error.message };
    }
});


// 클립보드 복사
ipcMain.handle('copy-to-clipboard', async (event, text) => {
    try {
        const { clipboard } = require('electron');
        clipboard.writeText(text);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});


// Claude API 이미지 호출
ipcMain.handle('call-claude-api-with-image', async (event, apiKey, prompt, base64Image, mediaType) => {
    try {
        const fetch = require('node-fetch');
        
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 2048,
                messages: [{
                    role: 'user',
                    content: [
                        {
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: mediaType || 'image/jpeg',
                                data: base64Image
                            }
                        },
                        {
                            type: 'text',
                            text: prompt
                        }
                    ]
                }]
            })
        });
        
        const data = await response.json();
        
        if (data.error) {
            return { success: false, error: data.error.message };
        }
        
        return { success: true, content: data.content[0].text };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// MP4 다운로드
ipcMain.handle('download-mp4', async (event, videoId, title, savePath) => {
    try {
        const url = `https://www.youtube.com/watch?v=${videoId}`;
        const fileName = `${title.replace(/[<>:"/\\|?*]/g, '_')}.mp4`;
        const fullPath = path.join(savePath, fileName);
        
        // 개발/프로덕션 환경 구분
        const isDev = !app.isPackaged;
        const ytdlpPath = isDev 
            ? path.join(__dirname, 'yt-dlp.exe')
            : path.join(process.resourcesPath, 'yt-dlp.exe');
        
        console.log('📍 ytdlpPath:', ytdlpPath);
        console.log('📍 파일 존재?:', fs.existsSync(ytdlpPath));
        
        // child_process로 직접 실행
        const { spawn } = require('child_process');
        
        return new Promise((resolve, reject) => {
            const args = [
                url,
                '-o', fullPath,
                '-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best'
            ];
            
            const process = spawn(ytdlpPath, args);
            
            process.on('close', (code) => {
                if (code === 0) {
                    resolve({ success: true, path: fullPath });
                } else {
                    reject(new Error(`다운로드 실패 (종료 코드: ${code})`));
                }
            });
            
            process.on('error', (error) => {
                reject(error);
            });
        });
        
    } catch (error) {
        return { success: false, error: error.message };
    }
});


// ============= 인증 시스템 =============

// 첫 실행 날짜 저장
ipcMain.handle('save-first-run-date', async () => {
    try {
        const firstRunDate = new Date().toISOString();
        fs.writeFileSync(path.join(app.getPath('userData'), 'first-run.json'), 
            JSON.stringify({ firstRunDate }));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 첫 실행 날짜 로드
ipcMain.handle('load-first-run-date', async () => {
    try {
        const filePath = path.join(app.getPath('userData'), 'first-run.json');
        if (fs.existsSync(filePath)) {
            const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
            return { success: true, firstRunDate: data.firstRunDate };
        }
        return { success: false };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 인증번호 저장
ipcMain.handle('save-license-key', async (event, licenseKey) => {
    try {
        fs.writeFileSync(path.join(app.getPath('userData'), 'license.json'), 
            JSON.stringify({ licenseKey, activatedAt: new Date().toISOString() }));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 인증번호 확인
ipcMain.handle('check-license', async () => {
    try {
        const filePath = path.join(app.getPath('userData'), 'license.json');
        if (fs.existsSync(filePath)) {
            const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
            return { success: true, licensed: true, licenseKey: data.licenseKey };
        }
        return { success: true, licensed: false };
    } catch (error) {
        return { success: false, error: error.message };
    }
});


// ============= 기기 인증 시스템 =============

// 컴퓨터 고유 ID 생성
function getMachineId() {
    const os = require('os');
    const crypto = require('crypto');
    
    // CPU, 호스트명, 플랫폼 조합으로 고유 ID 생성
    const cpus = os.cpus();
    const cpuModel = cpus.length > 0 ? cpus[0].model : 'unknown';
    const hostname = os.hostname();
    const platform = os.platform();
    const username = os.userInfo().username;
    
    const rawId = `${cpuModel}-${hostname}-${platform}-${username}`;
    const machineId = crypto.createHash('sha256').update(rawId).digest('hex').substring(0, 16);
    
    return machineId;
}

// 기기 ID 가져오기
ipcMain.handle('get-machine-id', async () => {
    try {
        const machineId = getMachineId();
        return { success: true, machineId: machineId };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 인증된 기기 ID 저장
ipcMain.handle('save-machine-id', async (event, machineId) => {
    try {
        const filePath = path.join(app.getPath('userData'), 'license.json');
        let licenseData = {};
        
        if (fs.existsSync(filePath)) {
            licenseData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        }
        
        licenseData.machineId = machineId;
        licenseData.registeredAt = new Date().toISOString();
        
        fs.writeFileSync(filePath, JSON.stringify(licenseData));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 저장된 기기 ID 확인
ipcMain.handle('check-machine-id', async () => {
    try {
        const filePath = path.join(app.getPath('userData'), 'license.json');
        
        if (fs.existsSync(filePath)) {
            const licenseData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
            return { success: true, savedMachineId: licenseData.machineId || null };
        }
        return { success: true, savedMachineId: null };
    } catch (error) {
        return { success: false, error: error.message };
    }
});