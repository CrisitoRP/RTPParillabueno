// ============================================
// 🔥 CONFIGURACIÓN DE FIREBASE
// ============================================

const firebaseConfig = {
    apiKey: "AIzaSyDg6385DAhQZAT6GTpbJAAzuFeVNdJQ98k",
    authDomain: "rtpparrillainterna.firebaseapp.com",
    projectId: "rtpparrillainterna",
    storageBucket: "rtpparrillainterna.firebasestorage.app",
    messagingSenderId: "588692425172",
    appId: "1:588692425172:web:2fd06dc5d8671987ea2e41"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ============================================
// 🎯 CLASE PRINCIPAL QR SCANNER
// ============================================
class QRScanner {
    constructor() {
        this.html5QrCode = null;
        this.isScanning = false;
        this.scannedData = null;
        this.history = [];
        this.historyListener = null;

        console.log('🚀 Iniciando QR Scanner...');
        this.init();
    }

    init() {
        this.setupUI();
        this.startScanner();
        this.setupFirebaseListener();
        this.updateStatus('🟢 Cámara iniciada', true);
    }

    setupUI() {
        this.readerElement = document.getElementById('reader');
        this.resultElement = document.getElementById('result');
        this.qrDataElement = document.getElementById('qrData');
        this.sendBtn = document.getElementById('sendBtn');
        this.scanAgainBtn = document.getElementById('scanAgainBtn');
        this.shareBtn = document.getElementById('shareBtn');
        this.dashboardBtn = document.getElementById('dashboardBtn');
        this.serverResponse = document.getElementById('serverResponse');
        this.historyList = document.getElementById('historyList');
        this.scanCount = document.getElementById('scanCount');
        this.statusText = document.getElementById('statusText');
        this.statusDot = document.querySelector('.status-dot');

        this.sendBtn.addEventListener('click', () => this.sendToFirebase());
        this.scanAgainBtn.addEventListener('click', () => this.resetScanner());
        this.shareBtn.addEventListener('click', () => this.shareLink());

        if (this.dashboardBtn) {
            this.dashboardBtn.addEventListener('click', () => {
                window.open('/dashboard.html', '_blank');
            });
        }
    }

    startScanner() {
        if (!this.readerElement) {
            console.error('❌ Elemento reader no encontrado');
            return;
        }

        this.html5QrCode = new Html5Qrcode("reader");

        const config = {
            fps: 15,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
            experimentalFeatures: {
                useBarCodeDetectorIfSupported: true
            }
        };

        this.html5QrCode.start(
            { facingMode: "environment" },
            config,
            (decodedText) => this.handleScanSuccess(decodedText),
            (error) => {
                if (!error.includes('No QR code found')) {
                    console.warn('⚠️ Error de escaneo:', error);
                }
            }
        ).then(() => {
            this.updateStatus('🟢 Cámara activa, escaneando...', true);
        }).catch(err => {
            console.error('❌ Error al iniciar cámara:', err);
            this.updateStatus('❌ Error: No se pudo acceder a la cámara', false);
            alert('❌ No se pudo acceder a la cámara.\n\nPor favor:\n1. Permite el acceso a la cámara\n2. Usa HTTPS (Firebase lo tiene)\n3. Asegúrate de tener una cámara');
        });
    }

    handleScanSuccess(decodedText) {
        if (this.isScanning) return;

        this.scannedData = decodedText;
        this.isScanning = true;

        console.log('✅ QR escaneado:', decodedText);

        this.qrDataElement.textContent = decodedText;
        this.resultElement.classList.remove('hidden');
        this.serverResponse.classList.add('hidden');

        if (navigator.vibrate) navigator.vibrate(200);

        this.stopScanner();
        this.updateStatus('⏸️ Escáner pausado', true);
    }

    async sendToFirebase() {
        if (!this.scannedData) {
            this.showResponse('❌ No hay datos para guardar', 'error');
            return;
        }

        this.sendBtn.disabled = true;
        this.sendBtn.textContent = '⏳ Guardando...';
        this.serverResponse.classList.add('hidden');

        try {
            const scanData = {
                data: this.scannedData,
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                userAgent: navigator.userAgent,
                platform: navigator.platform,
                language: navigator.language,
                type: 'QR Code',
                scannedAt: new Date().toISOString()
            };

            const docRef = await db.collection('scans').add(scanData);

            console.log('✅ Guardado en Firebase ID:', docRef.id);
            this.showResponse(`✅ ¡Escaneo guardado en Firebase! ID: ${docRef.id}`, 'success');

        } catch (error) {
            console.error('❌ Error al guardar:', error);
            this.showResponse(`❌ Error: ${error.message}`, 'error');
        } finally {
            this.sendBtn.disabled = false;
            this.sendBtn.textContent = '📤 Guardar en Firebase';
        }
    }

    setupFirebaseListener() {
        if (this.historyListener) {
            this.historyListener();
        }

        this.historyListener = db.collection('scans')
            .orderBy('timestamp', 'desc')
            .limit(20)
            .onSnapshot((snapshot) => {
                this.history = [];
                snapshot.forEach(doc => {
                    this.history.push({ id: doc.id, ...doc.data() });
                });
                this.renderHistory();
                this.updateScanCount();
            }, (error) => {
                console.error('❌ Error en listener:', error);
                this.historyList.innerHTML = `
                    <div class="loading-spinner">
                        ❌ Error al cargar historial en tiempo real
                        <br><small>${error.message}</small>
                    </div>
                `;
            });
    }

    renderHistory() {
        if (!this.historyList) return;

        if (this.history.length === 0) {
            this.historyList.innerHTML = `
                <div class="loading-spinner">📭 No hay escaneos guardados aún</div>
            `;
            return;
        }

        this.historyList.innerHTML = this.history.map(item => {
            const date = item.timestamp?.toDate?.() || new Date(item.scannedAt);
            const dataStr = item.data || 'Sin datos';
            const shortData = dataStr.length > 50 ? dataStr.substring(0, 50) + '...' : dataStr;

            return `
                <div class="history-item">
                    <span class="data">${this.escapeHTML(shortData)}</span>
                    <span class="timestamp">${date.toLocaleString()}</span>
                </div>
            `;
        }).join('');
    }

    updateScanCount() {
        if (this.scanCount) {
            const count = this.history.length;
            this.scanCount.textContent = `${count} escaneo${count !== 1 ? 's' : ''}`;
        }
    }

    updateStatus(text, isOk) {
        if (this.statusText) this.statusText.textContent = text;
        if (this.statusDot) {
            this.statusDot.className = 'status-dot' + (isOk ? '' : ' error');
        }
    }

    showResponse(message, type = 'success') {
        this.serverResponse.classList.remove('hidden', 'error');
        this.serverResponse.className = 'server-response' + (type === 'error' ? ' error' : '');
        this.serverResponse.innerHTML = message;
    }

    resetScanner() {
        this.scannedData = null;
        this.isScanning = false;
        this.resultElement.classList.add('hidden');
        this.serverResponse.classList.add('hidden');
        this.startScanner();
        this.updateStatus('🔄 Reiniciando escáner...', true);
    }

    stopScanner() {
        if (this.html5QrCode) {
            this.html5QrCode.stop().catch(err => {
                console.warn('⚠️ Error al detener:', err);
            });
        }
    }

    shareLink() {
        const url = window.location.href;

        if (navigator.share) {
            navigator.share({
                title: '📷 Escáner QR 24/7',
                text: 'Escanea códigos QR con esta herramienta - ¡Disponible 24/7!',
                url: url
            }).catch(err => {
                if (err.name !== 'AbortError') {
                    this.fallbackCopy(url);
                }
            });
        } else {
            this.fallbackCopy(url);
        }
    }

    fallbackCopy(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text)
                .then(() => alert('✅ Enlace copiado al portapapeles:\n' + text))
                .catch(() => {
                    prompt('📋 Copia este enlace manualmente:', text);
                });
        } else {
            prompt('📋 Copia este enlace manualmente:', text);
        }
    }

    escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}

// ============================================
// 🚀 INICIAR CUANDO EL DOM ESTÉ LISTO
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    if (typeof firebase === 'undefined') {
        console.error('❌ Firebase no cargado');
        document.body.innerHTML = `
            <div style="padding:20px;text-align:center;color:red;">
                ❌ Error: Firebase no se cargó correctamente
                <br><small>Verifica tu conexión a internet</small>
            </div>
        `;
        return;
    }

    try {
        new QRScanner();
    } catch (error) {
        console.error('❌ Error al iniciar:', error);
        document.body.innerHTML = `
            <div style="padding:20px;text-align:center;color:red;">
                ❌ Error al iniciar la aplicación
                <br><small>${error.message}</small>
            </div>
        `;
    }
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('❌ Promesa no manejada:', event.reason);
});

window.addEventListener('error', (event) => {
    console.error('❌ Error no manejado:', event.error);
});