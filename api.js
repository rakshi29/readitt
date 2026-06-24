import express from 'express';
import { Worker } from 'worker_threads';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './database.js'; 

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = express.Router();
const activeOtpRegistry = new Map();

// Strict Regex Validation Logic
function isValidIdentity(identity) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // Requires a '+' followed by 1 to 3 country code digits, then exactly 10 phone digits
    const phoneRegex = /^\+\d{1,3}\d{10}$/; 
    return emailRegex.test(identity) || phoneRegex.test(identity);
}

// --- AUTHENTICATION ROUTES ---
router.post('/auth/send-otp', (req, res) => {
    const { contactInfo } = req.body;
    if (!contactInfo || contactInfo.trim() === "") return res.status(400).json({ error: "Missing contact information." });
    
    const cleanKey = contactInfo.trim().toLowerCase();
    
    if (!isValidIdentity(cleanKey)) {
        return res.status(400).json({ error: "Invalid format. Use a valid email (test@gmail.com) or phone with country code (+919876543210)." });
    }

    const generatedOtp = String(Math.floor(1000 + Math.random() * 9000));
    activeOtpRegistry.set(cleanKey, generatedOtp);

    console.log(`\n=== 💬 READITT SECURE OTP DIALER ===\n📡 Transmitting token to: ${cleanKey}\n🔑 OTP VALUE: ${generatedOtp}\n====================================\n`);
    res.json({ success: true, message: "Security token compiled! Read your VS Code terminal log." });
});

router.post('/auth/register', (req, res) => {
    const { name, username, email, birthday, otp, appliedReferral } = req.body;
    const cleanKey = email ? email.trim().toLowerCase() : "";
    
    if (!activeOtpRegistry.has(cleanKey) || activeOtpRegistry.get(cleanKey) !== String(otp).trim()) {
        return res.status(400).json({ error: "Security validation error: Invalid or expired OTP." });
    }

    const newReferralCode = 'READ-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    let initialDiscount = 0;

    if (appliedReferral && appliedReferral.trim() !== "") {
        db.run("UPDATE users SET coupon_discount = 15 WHERE referral_code = ?", [appliedReferral.trim().toUpperCase()]);
        initialDiscount = 10;
    }

    // Password is no longer required or stored
    db.run(`INSERT INTO users (name, username, email, phone, birthday, referral_code, coupon_discount) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`, 
            [name, username, cleanKey, cleanKey, birthday, newReferralCode, initialDiscount], function(err) {
        if (err) return res.status(400).json({ error: "Username or Email/Phone is already registered." });
        activeOtpRegistry.delete(cleanKey);
        res.json({ success: true, user: { id: this.lastID, email: cleanKey, name, has_onboarded: 0 } });
    });
});

router.post('/auth/login', (req, res) => {
    const { loginCredential, otp } = req.body;
    const cleanKey = loginCredential ? loginCredential.trim().toLowerCase() : "";
    
    // Validate OTP instead of a password
    if (!activeOtpRegistry.has(cleanKey) || activeOtpRegistry.get(cleanKey) !== String(otp).trim()) {
        return res.status(401).json({ error: "Invalid OTP credentials." });
    }
    
    db.get("SELECT id, email, name, has_onboarded, referral_code, coupon_discount FROM users WHERE email = ? OR phone = ?", [cleanKey, cleanKey], (err, user) => {
        if (!user || err) return res.status(404).json({ error: "Account not found. Please sign up first." });
        activeOtpRegistry.delete(cleanKey);
        res.json({ success: true, user });
    });
});

router.post('/auth/onboard', (req, res) => {
    const { userId, authors } = req.body;
    const stmt = db.prepare("INSERT OR IGNORE INTO follows (user_id, author) VALUES (?, ?)");
    authors.forEach(author => stmt.run(userId, author));
    stmt.finalize();
    db.run("UPDATE users SET has_onboarded = 1 WHERE id = ?", [userId], () => res.json({ success: true }));
});

// --- CATALOG & ADMIN ROUTES ---
router.get('/books', (req, res) => {
    const { userId, kidsMode } = req.query;
    let query = `SELECT b.*, IFNULL(AVG(r.rating), 0) as avgRating, COUNT(r.id) as reviewCount FROM books b LEFT JOIN reviews r ON b.id = r.book_id `;
    if (kidsMode === 'true') query += ` WHERE b.is_kids_friendly = 1 `;
    query += ` GROUP BY b.id`;

    db.all(query, [], (err, allBooks) => {
        if (!userId) return res.json({ books: allBooks, recommendations: [] });
        db.all("SELECT author FROM follows WHERE user_id = ?", [userId], (err, followedAuthors) => {
            const authorList = followedAuthors.map(f => f.author);
            const recommendations = allBooks.filter(b => authorList.includes(b.author) && b.stock > 0);
            res.json({ books: allBooks, recommendations });
        });
    });
});

router.post('/admin/books', (req, res) => {
    const { title, author, genre, price, stock, suspenseBlurb, isKids } = req.body;
    db.run(`INSERT INTO books (title, author, genre, price, stock, suspense_blurb, is_kids_friendly) VALUES (?, ?, ?, ?, ?, ?, ?)`, [title, author, genre, price, stock, suspenseBlurb, isKids], () => res.json({ success: true }));
});

router.put('/admin/books/:id', (req, res) => {
    const { title, author, genre, price, stock, suspenseBlurb, isKids } = req.body;
    db.run(`UPDATE books SET title = ?, author = ?, genre = ?, price = ?, stock = ?, suspense_blurb = ?, is_kids_friendly = ? WHERE id = ?`, [title, author, genre, price, stock, suspenseBlurb, isKids, req.params.id], () => res.json({ success: true }));
});

router.delete('/admin/books/:id', (req, res) => {
    db.run("DELETE FROM books WHERE id = ?", [req.params.id], () => res.json({ success: true }));
});

// --- PLAYLISTS, TRACKING & CHECKOUT ---
router.post('/playlists', (req, res) => {
    const { userId, folderName, bookId } = req.body;
    db.run("INSERT OR IGNORE INTO playlists (user_id, folder_name, book_id) VALUES (?, ?, ?)", [userId, folderName, bookId], () => res.json({ success: true }));
});

router.get('/playlists/:userId', (req, res) => {
    db.all(`SELECT p.folder_name, b.id as bookId, b.title, b.author FROM playlists p JOIN books b ON p.book_id = b.id WHERE p.user_id = ?`, [req.params.userId], (err, rows) => res.json(rows));
});

router.get('/orders/:userId', (req, res) => {
    db.run(`UPDATE orders SET tracking_status = 
        CASE tracking_status 
            WHEN 'Ordered' THEN 'In Transit'
            WHEN 'In Transit' THEN 'Out for Delivery'
            WHEN 'Out for Delivery' THEN 'Delivered'
            ELSE 'Delivered'
        END
    WHERE user_id = ? AND tracking_status != 'Delivered'`, [req.params.userId], () => {
        db.all(`SELECT o.*, b.title FROM orders o JOIN books b ON o.book_id = b.id WHERE o.user_id = ? ORDER BY o.id DESC`, [req.params.userId], (err, rows) => res.json(rows));
    });
});

router.post('/checkout', (req, res) => {
    const { userId, cartItems, paymentMethod } = req.body;
    if (!cartItems || cartItems.length === 0) return res.status(400).json({ error: "Cart empty." });
    
    db.get("SELECT coupon_discount FROM users WHERE id = ?", [userId], (err, user) => {
        const discountRate = user ? user.coupon_discount : 0;
        const workerPath = path.resolve(__dirname, './orderWorker.js');
        let completedCount = 0;
        let errors = [];

        cartItems.forEach(item => {
            const worker = new Worker(workerPath, { workerData: { userId: parseInt(userId), bookId: parseInt(item.id), quantity: parseInt(item.quantity), paymentMethod, discountRate } });
            worker.on('message', (result) => {
                completedCount++;
                if (!result.success) errors.push(result.error);
                if (completedCount === cartItems.length) {
                    if (errors.length > 0) return res.status(400).json({ error: errors.join(" | ") });
                    res.json({ success: true, message: `Payment verified via ${paymentMethod}! Clear to read.` });
                }
            });
        });
    });
});

export default router;