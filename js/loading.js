// UNIVERSAL: js/loading.js - Loading animation controller

class LoadingManager {
    constructor() {
        this.loadingOverlay = null;
        this.init();
    }

    init() {
        // Create loading overlay if it doesn't exist
        if (!document.getElementById('loadingOverlay')) {
            this.createLoadingOverlay();
        }
        this.loadingOverlay = document.getElementById('loadingOverlay');
        
        // Add CSS animation keyframes dynamically
        this.addKeyframes();
        
        console.log("✅ Loading manager initialized");
    }

    createLoadingOverlay() {
        const overlay = document.createElement('div');
        overlay.id = 'loadingOverlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 248, 231, 0.95);
            display: none;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            font-family: 'Poppins', sans-serif;
            z-index: 9999;
            backdrop-filter: blur(5px);
        `;

        overlay.innerHTML = `
            <div class="spinner" style="
                border: 6px solid #FAF3E0;
                border-top: 6px solid #CC5500;
                border-radius: 50%;
                width: 60px;
                height: 60px;
                animation: spin 1s linear infinite;
            "></div>
            <p style="margin-top: 20px; font-size: 1.2rem; color: #4B2E05; font-weight: 500;">Loading...</p>
        `;

        document.body.appendChild(overlay);
    }

    addKeyframes() {
        if (!document.getElementById('loadingKeyframes')) {
            const style = document.createElement('style');
            style.id = 'loadingKeyframes';
            style.textContent = `
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                
                @keyframes fadeOut {
                    from { opacity: 1; }
                    to { opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
    }

    // Show loading with custom message
    show(message = 'Loading...') {
        if (!this.loadingOverlay) {
            this.init();
        }

        // Update message if provided
        const messageElement = this.loadingOverlay.querySelector('p');
        if (messageElement && message) {
            messageElement.textContent = message;
        }

        // Show with animation
        this.loadingOverlay.style.display = 'flex';
        this.loadingOverlay.style.animation = 'fadeIn 0.3s ease-in-out';
        
        console.log("🔄 Loading shown:", message);
    }

    // Hide loading with optional delay
    hide(delay = 0) {
        if (!this.loadingOverlay) return;

        if (delay > 0) {
            setTimeout(() => {
                this.hideImmediately();
            }, delay);
        } else {
            this.hideImmediately();
        }
    }

    hideImmediately() {
        if (!this.loadingOverlay) return;

        // Add fade out animation
        this.loadingOverlay.style.animation = 'fadeOut 0.3s ease-in-out';
        
        setTimeout(() => {
            this.loadingOverlay.style.display = 'none';
            this.loadingOverlay.style.animation = '';
        }, 300);
        
        console.log("✅ Loading hidden");
    }

    // Show loading for a specific duration
    showTemporary(message = 'Loading...', duration = 2000) {
        this.show(message);
        setTimeout(() => {
            this.hide();
        }, duration);
    }

    // Show loading while a promise is executing
    async wrapPromise(promise, loadingMessage = 'Loading...', successMessage = null) {
        this.show(loadingMessage);
        
        try {
            const result = await promise;
            
            if (successMessage) {
                this.show(successMessage);
                setTimeout(() => this.hide(), 1000);
            } else {
                this.hide();
            }
            
            return result;
        } catch (error) {
            this.hide();
            throw error;
        }
    }

    // Update loading message dynamically
    updateMessage(newMessage) {
        if (!this.loadingOverlay) return;
        
        const messageElement = this.loadingOverlay.querySelector('p');
        if (messageElement) {
            messageElement.textContent = newMessage;
        }
    }

    // Change spinner color
    setSpinnerColor(color) {
        if (!this.loadingOverlay) return;
        
        const spinner = this.loadingOverlay.querySelector('.spinner');
        if (spinner) {
            spinner.style.borderTopColor = color;
        }
    }

    // Change background color
    setBackgroundColor(color) {
        if (!this.loadingOverlay) return;
        this.loadingOverlay.style.background = color;
    }
}

// Create global instance
const loadingManager = new LoadingManager();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = loadingManager;
}

// Make available globally
window.loadingManager = loadingManager;

console.log("🎯 Loading manager ready to use");