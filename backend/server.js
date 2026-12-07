const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { query } = require('./database');

const app = express();

const configuredClientOrigins = (process.env.CLIENT_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
const localDevelopmentOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

const planetRoutes = require('./routes/planetRoutes');
const adminRoutes = require('./routes/adminRoutes');
const discoveryRoutes = require("./routes/discoveryRoutes");
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const projectRoutes = require('./routes/projectRoutes');
const galaxyRoutes = require('./routes/galaxyRoutes');
const socialRoutes = require('./routes/socialRoutes');
const { getCurrentUser } = require('./middleware/authentication');
const frontendPath = path.join(__dirname, '../frontend');

function protectPage(permission) {
    return async (req, res, next) => {
        try {
            const user = await getCurrentUser(req);
            if (!user) return res.redirect('/landing/landing.html');
            if (permission && !user[permission]) {
                return res.status(403).send('You do not have permission to access this page.');
            }
            next();
        } catch (error) {
            console.error('Could not check page access:', error);
            res.status(500).send('Unable to check your access right now.');
        }
    };
}

function protectAdminPanel(req, res, next) {
    getCurrentUser(req)
        .then(user => {
            if (!user) return res.redirect('/landing/landing.html');
            if (user.role !== 'admin') return res.status(403).send('Admin access is required to open this page.');
            next();
        })
        .catch(error => {
            console.error('Could not check admin panel access:', error);
            res.status(500).send('Unable to check your access right now.');
        });
}

app.use(cors({
    origin: (origin, callback) => {
        const isAllowed = !origin || localDevelopmentOrigin.test(origin) || configuredClientOrigins.includes(origin);
        callback(null, isAllowed ? origin : false);
    },
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/auth', authRoutes);

// Guard page routes before the static frontend middleware.
app.get('/login', (req, res) => res.redirect('/login/login.html'));
app.get('/universe/universe.html', protectPage(), (req, res) =>
    res.sendFile(path.join(frontendPath, 'universe/universe.html'))
);
app.get('/settings/settings.html', protectPage(), (req, res) =>
    res.sendFile(path.join(frontendPath, 'settings/settings.html'))
);
app.get('/profile/profile.html', protectPage(), (req, res) =>
    res.sendFile(path.join(frontendPath, 'profile/profile.html'))
);
app.get('/admin/panel.html', protectAdminPanel, (req, res) =>
    res.sendFile(path.join(frontendPath, 'admin/panel.html'))
);
app.get('/discovery/discovery.html', protectPage('canManageDiscoveries'), (req, res) =>
    res.sendFile(path.join(frontendPath, 'discovery/discovery.html'))
);
app.get('/projects/admin.html', protectPage('canManageProjects'), (req, res) =>
    res.sendFile(path.join(frontendPath, 'projects/admin.html'))
);
app.get('/galaxies/admin.html', protectPage('canManageGalaxies'), (req, res) =>
    res.sendFile(path.join(frontendPath, 'galaxies/admin.html'))
);
app.get('/planet/planet.html', protectPage('canManagePlanets'), (req, res) =>
    res.sendFile(path.join(frontendPath, 'planet/planet.html'))
);

// Keep direct static-page URLs behind the same session check as the named routes.
app.use(async (req, res, next) => {
    if (!req.path.toLowerCase().endsWith('.html')) return next();
    if (/^\/(?:login|signup)\/[^/]+\.html$/i.test(req.path)) return next();
    try {
        const user = await getCurrentUser(req);
        const isLandingPage = /(?:^|\/)landing\/landing\.html$/i.test(req.path);
        if (isLandingPage && user) return res.redirect('/universe/universe.html');
        if (!user) return res.redirect('/landing/landing.html');
        next();
    } catch (error) {
        console.error('Could not check page access:', error);
        res.status(500).send('Unable to check your access right now.');
    }
});

// Serve the shared images folder at http://localhost:3001/images
app.use('/images', express.static(path.join(__dirname, '../images')));
app.use('/references', express.static(path.join(__dirname, '../references')));
app.use('/user_icons', express.static(path.join(__dirname, '../user_icons')));
app.use(express.static(frontendPath));

app.use('/admin', adminRoutes);
app.use('/profiles', profileRoutes);
app.use('/planets', planetRoutes);
app.use('/discoveries', discoveryRoutes);
app.use('/projects', projectRoutes);
app.use('/galaxies', galaxyRoutes);
app.use('/social', socialRoutes);

app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, async () => {
    console.log(`\n=================================`);
    console.log(`🚀 Server running on port ${PORT}`);
    
    try {
        await query('SELECT 1');
        console.log(`✅ Database ${process.env.DB_NAME} connected successfully!`);
    } catch (error) {
        console.error(`❌ DATABASE CONNECTION FAILED: ${error.message}`);
    }
    console.log(`=================================\n`);
});
