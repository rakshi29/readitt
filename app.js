import express from 'express';
import rateLimit from 'express-rate-limit';
import apiRoutes from './api.js';

const app = express();
const port = process.env.PORT || 3000;

// Security: Rate limiting prevents hackers from brute-forcing OTPs
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: { error: "Too many requests from this IP, please try again later." }
});

app.use(express.json());
app.use(limiter);
app.use('/api', apiRoutes); 

app.get('/app-icon.png', (req, res) => {
    const svgPanda = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="35 15 85 140" width="100%" height="100%">
        <rect x="100" y="20" width="7" height="125" rx="1.5" fill="#242b1a"/>
        <line x1="100" y1="55" x2="107" y2="55" stroke="#ffffff" stroke-width="1.2"/>
        <line x1="100" y1="95" x2="107" y2="95" stroke="#ffffff" stroke-width="1.2"/>
        <polygon points="100,145 107,145 103.5,156" fill="#dfcbb5"/>
        <polygon points="102.5,153 104.5,153 103.5,156" fill="#242b1a"/>
        <path d="M 100,45 Q 85,42 90,30 Q 101,38 100,45 Z" fill="#15803d"/>
        <path d="M 107,70 Q 122,65 119,53 Q 108,62 107,70 Z" fill="#15803d"/>
        <path d="M 100,65 C 100,30 52,34 48,60 C 45,82 70,112 100,96 Z" fill="#ffffff" stroke="#242b1a" stroke-width="2.5"/>
        <ellipse cx="42" cy="40" rx="9" ry="11" fill="#2d3748" transform="rotate(-30 42 40)"/>
        <ellipse cx="62" cy="64" rx="6" ry="8" fill="#2d3748" transform="rotate(-20 62 64)"/>
        <ellipse cx="88" cy="62" rx="6" ry="8" fill="#2d3748" transform="rotate(20 88 62)"/>
        <circle cx="63" cy="62" r="1.8" fill="#ffffff"/>
        <circle cx="87" cy="60" r="1.8" fill="#ffffff"/>
        <ellipse cx="74" cy="74" rx="6" ry="4" fill="#fcfaf7"/>
        <ellipse cx="74" cy="72" rx="3" ry="1.8" fill="#1a202c"/>
        <path d="M 71 75 Q 74 78 77 75" fill="none" stroke="#2d3748" stroke-width="1.8" stroke-linecap="round"/>
        <ellipse cx="97" cy="83" rx="7" ry="5" fill="#2d3748" transform="rotate(-10 97 83)"/>
        <ellipse cx="95" cy="106" rx="8" ry="5" fill="#2d3748" transform="rotate(15 95 106)"/>
        <circle cx="54" cy="72" r="3" fill="#fbcfe8" opacity="0.7"/>
    </svg>`.trim();
    res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
    res.end(svgPanda);
});

// The main HTML frontend string
app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8"><title>Readitt — Secure Sandbox</title>
        <link rel="icon" href="/app-icon.png" type="image/png">
        <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
        <style>
            .no-scrollbar::-webkit-scrollbar { display: none; }
            .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        </style>
    </head>
    <body class="bg-[#fcfaf2] text-slate-700 min-h-screen font-sans flex flex-col antialiased transition-colors duration-500">
        
        <div id="login-gateway" class="flex-grow flex items-center justify-center p-6 bg-[#f4f0ea]">
            <div class="bg-white max-w-md w-full p-8 rounded-[2rem] shadow-xl border border-emerald-100/50 text-center space-y-4">
                <div class="w-24 h-24 mx-auto flex items-center justify-center overflow-hidden bg-emerald-50/40 rounded-[1.5rem] border border-emerald-100/30 p-2">
                    <img src="/app-icon.png" alt="Readitt Logo" class="w-full h-full object-contain">
                </div>
                <h2 class="text-3xl font-black text-slate-800 tracking-tight font-serif">readitt_</h2>
                <p class="text-[10px] text-slate-400">Passwordless Authentication Enabled</p>
                
                <div id="auth-forms" class="space-y-3 text-left text-xs">
                    <div id="reg-fields" class="hidden space-y-2">
                        <input type="text" id="reg-name" placeholder="Your Full Name" class="w-full bg-[#f7f9f6] border border-slate-200 rounded-xl p-3 outline-none focus:border-emerald-400" />
                        <input type="text" id="reg-username" placeholder="Choose Unique Username" class="w-full bg-[#f7f9f6] border border-slate-200 rounded-xl p-3 outline-none focus:border-emerald-400" />
                        <input type="date" id="reg-birthday" class="w-full bg-[#f7f9f6] border border-slate-200 rounded-xl p-3 outline-none focus:border-emerald-400" />
                        <input type="text" id="reg-referral" placeholder="Referral Code (Optional)" class="w-full bg-[#f7f9f6] border border-slate-200 rounded-xl p-3 outline-none focus:border-emerald-400" />
                    </div>

                    <div class="flex gap-2">
                        <input type="text" id="auth-identity" placeholder="Email OR Phone (+91...)" class="flex-grow bg-[#f7f9f6] border border-slate-200 rounded-xl p-3 outline-none focus:border-emerald-400" />
                        <button onclick="sendVerificationCode()" class="bg-[#e2f1e8] text-emerald-700 font-bold px-4 rounded-xl hover:bg-[#d2e8db] transition cursor-pointer">Get OTP</button>
                    </div>

                    <div id="otp-lock-fields" class="hidden space-y-3 w-full">
                        <input type="password" id="auth-otp" placeholder="Enter 4-Digit Secure OTP" class="w-full bg-amber-50/60 border border-amber-200 text-center font-bold rounded-xl p-3 tracking-widest outline-none" maxlength="4" />
                        <button id="main-auth-btn" onclick="executeLoginHandshake()" class="w-full bg-[#aac7b5] hover:bg-[#99b7a6] text-slate-800 font-extrabold p-3.5 rounded-xl transition shadow-md cursor-pointer">Authenticate & Enter</button>
                    </div>
                    
                    <div class="text-center pt-2">
                        <button id="toggle-auth-mode" onclick="toggleAuthView()" class="text-xs font-bold text-slate-400 underline cursor-pointer">New user? | Sign up</button>
                    </div>
                </div>
            </div>
        </div>

        <div id="onboarding-gateway" class="hidden flex-grow flex items-center justify-center p-6 bg-[#f4f0ea]">
            <div class="bg-white max-w-xl w-full p-8 rounded-[2rem] shadow-xl text-center">
                <h3 class="text-2xl font-black text-slate-800 tracking-tight">Curate Your Algorithm</h3>
                <p class="text-xs text-slate-400 mt-1 mb-6">Type in the names of your favorite authors to build your discovery matrix.</p>
                
                <div class="flex gap-2 mb-4">
                    <input type="text" id="custom-author-input" placeholder="e.g., J.K. Rowling, Stephen King..." class="flex-grow bg-[#f7f9f6] border border-slate-200 rounded-xl p-3 outline-none focus:border-emerald-400 text-xs" />
                    <button onclick="addCustomAuthor()" class="bg-[#e2f1e8] text-emerald-700 font-bold px-4 rounded-xl hover:bg-[#d2e8db] transition cursor-pointer text-xs">Add</button>
                </div>
                
                <div class="flex flex-wrap gap-2 p-2 min-h-[60px] bg-slate-50 rounded-xl border border-slate-100" id="author-onboarding-box">
                    <p class="text-[10px] text-slate-400 italic w-full pt-3" id="author-placeholder-text">No authors added yet.</p>
                </div>
                
                <button onclick="submitOnboarding()" class="w-full bg-[#aac7b5] text-slate-800 font-extrabold p-3.5 rounded-xl transition mt-6 shadow-sm cursor-pointer text-xs">Launch Dashboard</button>
            </div>
        </div>

        <div id="main-application" class="hidden flex-col flex-grow">
            <header class="bg-white/80 backdrop-blur-md border-b border-slate-100 p-4 sticky top-0 z-40 flex justify-between items-center px-6 shadow-xs">
                <div class="flex items-center gap-2">
                    <div class="w-10 h-10 flex items-center justify-center overflow-hidden bg-emerald-50/40 rounded-xl p-1 border border-emerald-100/20">
                        <img src="/app-icon.png" alt="Readitt Logo" class="w-full h-full object-contain">
                    </div>
                    <span class="text-xl font-black text-slate-800 tracking-tighter font-serif">readitt_</span>
                </div>
                
                <div class="flex items-center bg-[#f1eeeb] p-1 rounded-full text-xs font-bold border">
                    <button id="profile-adult-btn" onclick="switchProfileMode(false)" class="bg-white text-slate-700 px-4 py-1.5 rounded-full shadow-xs transition cursor-pointer">Standard Mode</button>
                    <button id="profile-kids-btn" onclick="switchProfileMode(true)" class="text-slate-400 px-4 py-1.5 rounded-full transition cursor-pointer">🧒 Kids Safe View</button>
                </div>

                <div class="flex items-center gap-2">
                    <button onclick="toggleTabs('reels')" class="text-xs bg-[#fcdfd7] text-orange-800 font-extrabold px-3 py-2 rounded-xl hover:bg-[#fbcbc3] transition cursor-pointer">🔥 Reels</button>
                    <button onclick="toggleTabs('catalog')" class="text-xs bg-[#e2f1e8] text-emerald-800 font-extrabold px-3 py-2 rounded-xl hover:bg-[#cbe3d7] transition cursor-pointer">📚 Catalog</button>
                    <button onclick="toggleTabs('admin')" class="text-xs bg-[#e0e7ff] text-indigo-800 font-extrabold px-3 py-2 rounded-xl hover:bg-[#cbd5e1] transition cursor-pointer">🛠️ Admin</button>
                    <button onclick="toggleTabs('orders')" class="text-xs bg-[#fae8ff] text-purple-800 font-extrabold px-3 py-2 rounded-xl hover:bg-[#ebd5e1] transition cursor-pointer">📦 Orders</button>
                </div>
            </header>

            <div class="max-w-6xl w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 flex-grow">
                <div class="lg:col-span-2">
                    <div id="reels-view-panel" class="h-[70vh] bg-slate-900 rounded-[2rem] p-1 overflow-y-scroll scroll-snap-y mandatory no-scrollbar hidden shadow-inner border border-slate-800">
                        <div id="reels-container-node" class="h-full w-full"></div>
                    </div>

                    <div id="catalog-view-panel" class="space-y-6">
                        <div>
                            <h3 class="text-xs uppercase font-extrabold tracking-widest text-emerald-600 font-mono mb-2">✨ Curated Shelf Matches</h3>
                            <div id="recommendation-shelf" class="grid gap-3 grid-cols-1 sm:grid-cols-2"></div>
                        </div>
                        <div>
                            <h2 class="text-xl font-black text-slate-800 mb-3 font-serif">Explore Full Library</h2>
                            <div id="catalog-shelf" class="space-y-3"></div>
                        </div>
                    </div>

                    <div id="orders-view-panel" class="bg-white p-6 rounded-[2rem] border border-slate-100 hidden space-y-4">
                        <h2 class="text-xl font-black text-slate-800 font-serif">Your Order Timeline Pipeline</h2>
                        <div id="orders-timeline-shelf" class="space-y-4 text-xs"></div>
                    </div>

                    <div id="admin-view-panel" class="bg-white p-6 rounded-[2rem] border border-slate-100 hidden space-y-4 text-xs">
                        <h2 class="text-xl font-black text-slate-800 font-serif">Admin Inventory Operations</h2>
                        <input type="hidden" id="adm-book-id" />
                        <div class="grid grid-cols-2 gap-3">
                            <input type="text" id="adm-title" placeholder="Book Title" class="bg-[#fcfaf7] border border-slate-200 p-3 rounded-xl outline-none" />
                            <input type="text" id="adm-author" placeholder="Author Name" class="bg-[#fcfaf7] border border-slate-200 p-3 rounded-xl outline-none" />
                        </div>
                        <div class="grid grid-cols-3 gap-3">
                            <input type="text" id="adm-genre" placeholder="Genre" class="bg-[#fcfaf7] border border-slate-200 p-3 rounded-xl outline-none" />
                            <input type="number" id="adm-price" placeholder="Price ($)" class="bg-[#fcfaf7] border border-slate-200 p-3 rounded-xl outline-none" />
                            <input type="number" id="adm-stock" placeholder="Stock Level count" class="bg-[#fcfaf7] border border-slate-200 p-3 rounded-xl outline-none" />
                        </div>
                        <textarea id="adm-blurb" placeholder="Suspense summary cliffhanger hook blurb for Reels Discovery Feed..." class="w-full bg-[#fcfaf7] border border-slate-200 p-3 rounded-xl h-20 outline-none"></textarea>
                        <div class="flex items-center gap-2">
                            <input type="checkbox" id="adm-kids" class="scale-125 accent-emerald-500 cursor-pointer" />
                            <label class="font-bold text-slate-600">Flag as Kids-Friendly Asset</label>
                        </div>
                        <div class="flex gap-2 pt-2">
                            <button onclick="saveAdminBook()" class="bg-[#aac7b5] text-slate-800 font-bold p-3 rounded-xl px-6 shadow-xs cursor-pointer">Publish Changes</button>
                            <button onclick="clearAdminForm()" class="bg-slate-50 border text-slate-500 font-bold p-3 rounded-xl px-4 cursor-pointer">Clear Form</button>
                        </div>
                    </div>
                </div>

                <div class="space-y-4 text-xs">
                    <div class="bg-gradient-to-br from-[#aac7b5]/30 to-[#e2f1e8]/20 p-5 rounded-[2rem] border border-emerald-100 text-slate-700">
                        <h4 class="font-black text-emerald-800 font-serif">🎟️ Share Referral Circle Loop</h4>
                        <p class="text-[10px] text-slate-400 mt-0.5">Invite friends! They save $10, and you score 15% discount wallet coupons!</p>
                        <div class="bg-white/80 p-2.5 rounded-xl border border-emerald-100 flex justify-between items-center font-mono mt-3">
                            <span id="user-referral-badge" class="font-bold text-sm tracking-wider text-emerald-900">READ-XXXX</span>
                            <span class="text-[9px] bg-[#aac7b5] font-sans font-bold text-slate-700 px-2 py-0.5 rounded-md">Active</span>
                        </div>
                    </div>

                    <div class="bg-white border border-slate-100 p-5 rounded-[2rem] space-y-4 shadow-xs">
                        <h3 class="text-sm font-black text-slate-800 border-b pb-2 flex justify-between items-center font-serif">
                            <span>🛍️ Shopping Basket</span>
                            <div id="reservation-timer-banner" class="hidden text-[10px] bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded-lg font-mono font-bold animate-pulse">
                                ⏱️ Hold: <span id="hold-clock">15:00</span>
                            </div>
                        </h3>
                        
                        <div id="cart-items-deck" class="space-y-2 max-h-40 overflow-y-auto no-scrollbar">
                            <p class="text-slate-400 italic">Basket is empty.</p>
                        </div>

                        <div class="border-t pt-2 space-y-1.5 font-medium text-slate-500 border-dashed">
                            <div class="flex justify-between"><span>Subtotal:</span><span id="calc-subtotal" class="font-mono">$0.00</span></div>
                            <div class="flex justify-between text-emerald-700"><span>Wallet Discount:</span><span id="calc-discount" class="font-mono">-$0.00</span></div>
                            <div class="flex justify-between"><span>Shipping:</span><span id="calc-shipping" class="font-mono">$3.50</span></div>
                            <div class="flex justify-between text-slate-800 font-black border-t pt-2 text-sm">
                                <span>Final Total:</span><span id="cart-total" class="text-emerald-700 font-mono">$0.00</span>
                            </div>
                        </div>

                        <div class="border-t pt-2 space-y-2">
                            <label class="font-bold text-slate-600 block">Select Payment Gateway:</label>
                            <select id="payment-gateway-selector" class="w-full bg-[#fcfaf7] border border-slate-200 p-2.5 rounded-xl font-semibold outline-none focus:border-emerald-400 cursor-pointer">
                                <option value="UPI Channel">📱 UPI Channels</option>
                                <option value="Credit / Debit Cards">💳 Card Gateways</option>
                                <option value="Cash On Delivery (COD)">📦 Cash On Delivery (COD)</option>
                            </select>
                            <button onclick="executeCheckoutPipeline()" class="w-full bg-[#aac7b5] hover:bg-[#99b7a6] text-slate-800 font-extrabold p-3 rounded-xl transition shadow-xs cursor-pointer">
                                Secure Purchase
                            </button>
                        </div>
                    </div>

                    <div class="bg-white border border-slate-100 p-5 rounded-[2rem] shadow-xs">
                        <h4 class="font-black text-slate-800 border-b pb-2 mb-2 font-serif">📁 Custom Playlists</h4>
                        <div id="playlist-folders-shelf" class="space-y-2 text-slate-400 italic">No folder lists yet.</div>
                    </div>
                </div>
            </div>
        </div>

        <script>
            let sessionUser = null;
            let chosenAuthors = [];
            let virtualCart = [];
            let cachedBooks = [];
            let kidsModeActive = false;
            let isSignUpMode = false;
            let lockedContactValue = ""; 
            let checkoutCountdownTimer = null;

            function toggleAuthView() {
                isSignUpMode = !isSignUpMode;
                document.getElementById('reg-fields').classList.toggle('hidden');
                document.getElementById('toggle-auth-mode').innerText = isSignUpMode ? "Already have an account? | Sign in" : "New user? | Sign up";
            }

            async function sendVerificationCode() {
                const contactInfo = document.getElementById('auth-identity').value;
                if(!contactInfo || contactInfo.trim() === "") return alert("Please enter contact information details.");
                
                // Front-end strict regex validation
                const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
                const phoneRegex = /^\\+\\d{1,3}\\d{10}$/; 
                
                if (!emailRegex.test(contactInfo.trim()) && !phoneRegex.test(contactInfo.trim())) {
                    return alert("Security Refusal: You must provide a valid email (example@gmail.com) OR a valid phone number WITH country code (+919876543210).");
                }
                
                lockedContactValue = contactInfo.trim().toLowerCase(); 
                
                const res = await fetch('/api/auth/send-otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contactInfo: lockedContactValue })
                });
                const d = await res.json();
                
                if(d.error) return alert(d.error);
                
                document.getElementById('otp-lock-fields').classList.remove('hidden');
                alert(d.message);
            }

            async function executeLoginHandshake() {
                const otp = document.getElementById('auth-otp').value;
                if (!otp || otp.length !== 4) return alert("Please enter the 4-digit OTP.");
                
                if (isSignUpMode) {
                    if (!lockedContactValue) return alert("Generate an OTP code first.");
                    const name = document.getElementById('reg-name').value;
                    const username = document.getElementById('reg-username').value;
                    const birthday = document.getElementById('reg-birthday').value;
                    const appliedReferral = document.getElementById('reg-referral').value;

                    const res = await fetch('/api/auth/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, username, email: lockedContactValue, birthday, otp: String(otp).trim(), appliedReferral })
                    });
                    const data = await res.json();
                    if(data.success) processAuthSuccess(data.user);
                    else alert(data.error);
                } else {
                    const identity = document.getElementById('auth-identity').value;
                    const res = await fetch('/api/auth/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ loginCredential: identity, otp: String(otp).trim() })
                    });
                    const data = await res.json();
                    if(data.success) processAuthSuccess(data.user);
                    else alert(data.error);
                }
            }

            function processAuthSuccess(user) {
                sessionUser = user;
                document.getElementById('login-gateway').classList.add('hidden');
                if(user.has_onboarded === 0) {
                    document.getElementById('onboarding-gateway').classList.remove('hidden');
                } else launchApplicationLibrary();
            }

            function addCustomAuthor() {
                const input = document.getElementById('custom-author-input');
                const authorName = input.value.trim();
                
                if(authorName === "") return;
                if(!chosenAuthors.includes(authorName)) {
                    chosenAuthors.push(authorName);
                    renderAuthorsBox();
                }
                input.value = "";
            }

            function renderAuthorsBox() {
                const box = document.getElementById('author-onboarding-box');
                if(chosenAuthors.length === 0) {
                    box.innerHTML = '<p class="text-[10px] text-slate-400 italic w-full pt-3" id="author-placeholder-text">No authors added yet.</p>';
                    return;
                }
                
                box.innerHTML = chosenAuthors.map(a => \`
                    <span class="bg-[#e2f1e8] text-emerald-800 font-bold px-3 py-1.5 rounded-full text-[10px] flex items-center gap-1 shadow-xs">
                        \${a}
                        <button onclick="removeAuthor('\${a}')" class="text-emerald-600 hover:text-emerald-900 ml-1">✖</button>
                    </span>
                \`).join('');
            }

            function removeAuthor(name) {
                chosenAuthors = chosenAuthors.filter(a => a !== name);
                renderAuthorsBox();
            }

            async function submitOnboarding() {
                if(chosenAuthors.length === 0) return alert("Add at least one author to curate your matrix.");
                await fetch('/api/auth/onboard', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: sessionUser.id, authors: chosenAuthors })
                });
                document.getElementById('onboarding-gateway').classList.add('hidden');
                launchApplicationLibrary();
            }

            function launchApplicationLibrary() {
                document.getElementById('main-application').classList.remove('hidden');
                if(sessionUser.referral_code) {
                    document.getElementById('user-referral-badge').innerText = sessionUser.referral_code;
                }
                refreshPlatformData();
                refreshPlaylistsView();
                refreshTrackingTimelines();
            }

            function toggleTabs(activeTab) {
                document.getElementById('reels-view-panel').classList.toggle('hidden', activeTab !== 'reels');
                document.getElementById('catalog-view-panel').classList.toggle('hidden', activeTab !== 'catalog');
                document.getElementById('orders-view-panel').classList.toggle('hidden', activeTab !== 'orders');
                document.getElementById('admin-view-panel').classList.toggle('hidden', activeTab !== 'admin');
            }

            function switchProfileMode(isKids) {
                kidsModeActive = isKids;
                document.getElementById('profile-adult-btn').className = isKids ? "text-slate-500 px-4 py-1.5 rounded-full transition cursor-pointer" : "bg-white text-slate-800 px-4 py-1.5 rounded-full shadow-xs transition cursor-pointer";
                document.getElementById('profile-kids-btn').className = isKids ? "bg-white text-slate-800 px-4 py-1.5 rounded-full shadow-xs transition cursor-pointer" : "text-slate-500 px-4 py-1.5 rounded-full transition cursor-pointer";
                
                document.body.style.backgroundColor = isKids ? "#edf7f4" : "#fcfaf2";
                refreshPlatformData();
            }

            async function refreshPlatformData() {
                const res = await fetch(\`/api/books?userId=\${sessionUser.id}&kidsMode=\${kidsModeActive}\`);
                const data = await res.json();
                cachedBooks = data.books;

                const catShelf = document.getElementById('catalog-shelf');
                catShelf.innerHTML = data.books.map(b => \`
                    <div class="bg-white border border-slate-100 p-5 rounded-2xl flex justify-between items-center transition hover:shadow-xs">
                        <div>
                            <span class="text-[9px] uppercase font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-mono">\${b.genre}</span>
                            <h4 class="text-base font-black text-slate-800 mt-1 font-serif">\${b.title}</h4>
                            <p class="text-xs text-slate-400">By \${b.author} | Inventory: \${b.stock}</p>
                            <div class="flex gap-3 mt-2">
                                <button onclick="saveToFolderPlaylist(\${b.id})" class="text-[10px] font-bold text-slate-400 hover:text-emerald-600 cursor-pointer">🐼 Folder</button>
                                <button onclick="loadBookToAdminConsole(\${b.id})" class="text-[10px] font-bold text-slate-400 hover:text-indigo-600 cursor-pointer">📝 Edit</button>
                                <button onclick="deleteBookRecord(\${b.id})" class="text-[10px] font-bold text-rose-400 hover:text-rose-600 cursor-pointer">🗑️ Delete</button>
                            </div>
                        </div>
                        <div class="text-right flex flex-col items-end gap-2">
                            <span class="text-sm font-black text-slate-800 font-mono">\$\${b.price}</span>
                            <button onclick="addToBag(\${b.id})" class="bg-[#aac7b5] text-slate-800 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer">Add to Bag</button>
                        </div>
                    </div>\`).join('');

                const recShelf = document.getElementById('recommendation-shelf');
                recShelf.innerHTML = data.recommendations.map(b => \`
                    <div class="bg-gradient-to-br from-emerald-500/5 to-teal-500/5 border border-emerald-100/40 p-4 rounded-xl flex justify-between items-center shadow-xs">
                        <div>
                            <h4 class="text-xs font-extrabold text-slate-800">\${b.title}</h4>
                            <p class="text-[10px] text-slate-400">By \${b.author}</p>
                        </div>
                        <button onclick="addToBag(\${b.id})" class="bg-[#aac7b5] text-slate-800 font-bold text-[10px] px-2.5 py-1.5 rounded-lg shadow-xs cursor-pointer">Add</button>
                    </div>\`).join('');

                const reelsContainer = document.getElementById('reels-container-node');
                reelsContainer.innerHTML = data.books.map(b => \`
                    <div class="h-full w-full flex-shrink-0 flex flex-col justify-between p-8 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 text-white border-b border-slate-800 scroll-snap-align-start">
                        <div class="space-y-4 max-w-md mx-auto my-auto text-center">
                            <span class="text-[10px] tracking-widest font-mono text-emerald-400 uppercase bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">\${b.genre}</span>
                            <h2 class="text-2xl font-black tracking-tight text-white font-serif">\${b.title}</h2>
                            <p class="text-sm font-medium text-slate-400">By \${b.author}</p>
                            <div class="py-4 border-y border-slate-800/60 my-2">
                                <p class="text-sm italic text-slate-200 leading-relaxed font-serif">"\${b.suspense_blurb || 'No summary blurb added yet.'}"</p>
                            </div>
                        </div>
                        <div class="w-full max-w-md mx-auto flex justify-between items-center bg-slate-900/60 p-4 border border-slate-800 rounded-2xl shadow-xl">
                            <span class="text-base font-black text-emerald-400 font-mono">\$\${b.price}</span>
                            <button onclick="addToBag(\${b.id})" class="bg-[#aac7b5] text-slate-800 text-xs font-extrabold px-5 py-2.5 rounded-xl cursor-pointer">🛒 Add to Bag</button>
                        </div>
                    </div>\`).join('');

                renderBasketWidget();
            }

            async function saveAdminBook() {
                const id = document.getElementById('adm-book-id').value;
                const payload = {
                    title: document.getElementById('adm-title').value,
                    author: document.getElementById('adm-author').value,
                    genre: document.getElementById('adm-genre').value,
                    price: parseFloat(document.getElementById('adm-price').value || 0),
                    stock: parseInt(document.getElementById('adm-stock').value || 0),
                    suspenseBlurb: document.getElementById('adm-blurb').value,
                    isKids: document.getElementById('adm-kids').checked ? 1 : 0
                };

                const method = id ? 'PUT' : 'POST';
                const url = id ? \`/api/admin/books/\${id}\` : '/api/admin/books';

                await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });

                clearAdminForm();
                refreshPlatformData();
                alert("Book records saved securely.");
            }

            function loadBookToAdminConsole(bookId) {
                const book = cachedBooks.find(b => b.id === bookId);
                if(!book) return;
                document.getElementById('adm-book-id').value = book.id;
                document.getElementById('adm-title').value = book.title;
                document.getElementById('adm-author').value = book.author;
                document.getElementById('adm-genre').value = book.genre;
                document.getElementById('adm-price').value = book.price;
                document.getElementById('adm-stock').value = book.stock;
                document.getElementById('adm-blurb').value = book.suspense_blurb;
                document.getElementById('adm-kids').checked = book.is_kids_friendly === 1;
                toggleTabs('admin');
            }

            async function deleteBookRecord(bookId) {
                if(!confirm("Erase this database book entry?")) return;
                await fetch(\`/api/admin/books/\${bookId}\`, { method: 'DELETE' });
                refreshPlatformData();
            }

            function clearAdminForm() {
                document.getElementById('adm-book-id').value = "";
                document.getElementById('adm-title').value = "";
                document.getElementById('adm-author').value = "";
                document.getElementById('adm-genre').value = "";
                document.getElementById('adm-price').value = "";
                document.getElementById('adm-stock').value = "";
                document.getElementById('adm-blurb').value = "";
                document.getElementById('adm-kids').checked = false;
            }

            function addToBag(bookId) {
                const targetBook = cachedBooks.find(b => b.id === bookId);
                if (!targetBook) return;
                const existing = virtualCart.find(item => item.id === bookId);
                if (existing) existing.quantity++;
                else virtualCart.push({ id: bookId, title: targetBook.title, price: targetBook.price, quantity: 1 });
                
                triggerReservationHoldTimer();
                renderBasketWidget();
            }

            function adjustBasketQuantity(bookId, delta) {
                const item = virtualCart.find(i => i.id === bookId);
                if (!item) return;
                item.quantity += delta;
                if (item.quantity <= 0) virtualCart = virtualCart.filter(i => i.id !== bookId);
                if(virtualCart.length === 0) stopReservationTimer();
                renderBasketWidget();
            }

            function triggerReservationHoldTimer() {
                stopReservationTimer();
                document.getElementById('reservation-timer-banner').classList.remove('hidden');
                let timeLimitSeconds = 15 * 60;

                checkoutCountdownTimer = setInterval(() => {
                    timeLimitSeconds--;
                    const mins = String(Math.floor(timeLimitSeconds / 60)).padStart(2, '0');
                    const secs = String(timeLimitSeconds % 60).padStart(2, '0');
                    document.getElementById('hold-clock').innerText = \`\${mins}:\${secs}\`;

                    if (timeLimitSeconds <= 0) {
                        stopReservationTimer();
                        virtualCart = [];
                        renderBasketWidget();
                        alert("⏱️ Basket hold reservation timer expired! Stock released back to store.");
                    }
                }, 1000);
            }

            function stopReservationTimer() {
                if (checkoutCountdownTimer) clearInterval(checkoutCountdownTimer);
                document.getElementById('reservation-timer-banner').classList.add('hidden');
            }

            function renderBasketWidget() {
                const deck = document.getElementById('cart-items-deck');
                if (virtualCart.length === 0) {
                    deck.innerHTML = '<p class="text-slate-400 italic">Basket is empty.</p>';
                    document.getElementById('calc-subtotal').innerText = '$0.00';
                    document.getElementById('calc-discount').innerText = '-$0.00';
                    document.getElementById('cart-total').innerText = '$0.00';
                    return;
                }

                let subtotal = 0;
                deck.innerHTML = virtualCart.map(item => {
                    subtotal += item.price * item.quantity;
                    return \`
                        <div class="flex justify-between items-center bg-[#fcfbf9] p-2 rounded-xl border border-slate-100">
                            <div>
                                <h5 class="font-bold text-slate-800">\${item.title}</h5>
                                <p class="text-[10px] text-slate-400">\$\${item.price} x \${item.quantity}</p>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <button onclick="adjustBasketQuantity(\${item.id}, -1)" class="w-5 h-5 bg-white border rounded font-bold text-center cursor-pointer">-</button>
                                <button onclick="adjustBasketQuantity(\${item.id}, 1)" class="w-5 h-5 bg-white border rounded font-bold text-center cursor-pointer">+</button>
                            </div>
                        </div>\`;
                }).join('');

                const discountRate = parseFloat(sessionUser.coupon_discount || 0);
                const computedDiscount = subtotal * (discountRate / 100);
                const shippingCost = 3.50;
                const finalGrandTotal = (subtotal - computedDiscount) + shippingCost;

                document.getElementById('calc-subtotal').innerText = '$' + subtotal.toFixed(2);
                document.getElementById('calc-discount').innerText = '-$' + computedDiscount.toFixed(2);
                document.getElementById('cart-total').innerText = '$' + finalGrandTotal.toFixed(2);
            }

            async function saveToFolderPlaylist(bookId) {
                const folderName = prompt("Enter category folder name:", "My Reading Checklist");
                if(!folderName) return;
                await fetch('/api/playlists', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: sessionUser.id, folderName, bookId })
                });
                refreshPlaylistsView();
            }

            async function refreshPlaylistsView() {
                const res = await fetch('/api/playlists/' + sessionUser.id);
                const rows = await res.json();
                const shelf = document.getElementById('playlist-folders-shelf');
                if(rows.length === 0) {
                    shelf.innerHTML = '<p class="text-slate-400 italic">No category lists saved.</p>';
                    return;
                }
                const groups = {};
                rows.forEach(r => {
                    if(!groups[r.folder_name]) groups[r.folder_name] = [];
                    groups[r.folder_name].push(r);
                });

                shelf.innerHTML = Object.keys(groups).map(folder => \`
                    <div class="bg-[#fcfbf9] border border-slate-100 p-3 rounded-xl mb-2 shadow-xs">
                        <h5 class="font-extrabold text-slate-800 flex items-center gap-1">📁 \${folder}</h5>
                        <ul class="list-disc pl-2 mt-1 text-[11px] text-slate-500 space-y-1">
                            \${groups[folder].map(b => \`
                                <div class="flex justify-between items-center gap-1">
                                    <span class="truncate text-slate-600 font-medium">\${b.title}</span>
                                    <button onclick="addToBag(\${b.bookId})" class="text-[9px] text-emerald-700 font-bold border border-emerald-200 px-1.5 py-0.5 rounded-md bg-[#e2f1e8] cursor-pointer">Add</button>
                                </div>\`).join('')}
                        </ul>
                    </div>\`).join('');
            }

            async function refreshTrackingTimelines() {
                const res = await fetch('/api/orders/' + sessionUser.id);
                const rows = await res.json();
                const timelineShelf = document.getElementById('orders-timeline-shelf');
                
                if(rows.length === 0) {
                    timelineShelf.innerHTML = '<p class="text-slate-400 italic">No order entries flagged.</p>';
                    return;
                }

                timelineShelf.innerHTML = rows.map(order => {
                    const statusStates = ['Ordered', 'In Transit', 'Out for Delivery', 'Delivered'];
                    const activeIdx = statusStates.indexOf(order.tracking_status || 'Ordered');

                    return \`
                        <div class="bg-[#fcfbf9] border border-slate-100 p-4 rounded-xl space-y-3 shadow-xs">
                            <div class="flex justify-between font-bold">
                                <span class="text-slate-800 font-serif text-sm font-black">\${order.title} (Qty: \${order.quantity})</span>
                                <span class="text-slate-400 font-mono">ID: #\${order.id}</span>
                            </div>
                            <div class="flex justify-between items-center relative pt-2">
                                \${statusStates.map((state, idx) => \`
                                    <div class="flex flex-col items-center flex-1 relative z-10">
                                        <div class="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[9px] \${idx <= activeIdx ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'}" title="\${state}">
                                            \${idx + 1}
                                        </div>
                                        <span class="text-[9px] mt-1 font-bold \${idx <= activeIdx ? 'text-slate-700' : 'text-slate-400'}" style="text-align: center;">\${state}</span>
                                    </div>\`).join('')}
                                <div class="absolute top-4.5 left-8 right-8 h-0.5 bg-slate-100 -z-0"></div>
                                <div class="absolute top-4.5 left-8 h-0.5 bg-emerald-500 -z-0 transition-all duration-500" style="width: \${(activeIdx / 3) * 80}%"></div>
                            </div>
                        </div>\`;
                }).join('');
            }

            async function executeCheckoutPipeline() {
                if(virtualCart.length === 0) return alert("Basket is empty.");
                const gate = document.getElementById('payment-gateway-selector').value;

                const res = await fetch('/api/checkout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: sessionUser.id, cartItems: virtualCart, paymentMethod: gate })
                });
                const data = await res.json();
                if(data.success) {
                    alert(data.message);
                    stopReservationTimer();
                    virtualCart = [];
                    refreshPlatformData();
                    refreshTrackingTimelines();
                    toggleTabs('orders');
                } else {
                    alert("Checkout Refusal: " + data.error);
                }
            }
        </script>
    </body>
    </html>
    `);
});

// We bind to '0.0.0.0' so it exposes the port to your Local Area Network
app.listen(port, '0.0.0.0', () => {
    console.log(`\n🚀 Readitt Core operational on port ${port}.`);
    console.log(`📱 To access on your phone, connect to the same Wi-Fi network.`);
    console.log(`   Open your phone browser and navigate to: http://<YOUR-LAPTOP-IP-ADDRESS>:3000\n`);
});