const express = require("express");
const router = express.Router();
const multer = require("multer");

const discoveryController = require("../controllers/discoveryController");
const { requireAuth, requirePermission } = require("../middleware/authentication");

// Use memoryStorage to hold uploads in RAM buffer
const upload = multer({ storage: multer.memoryStorage() });
const shareUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => callback(null, file.mimetype.startsWith('image/'))
});
const editUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => callback(null, file.mimetype.startsWith('image/'))
});

router.get("/planets/search", requirePermission("canManageDiscoveries"), discoveryController.searchPlanets);
router.get("/planets/:planetname/associations", requirePermission("canManageDiscoveries"), discoveryController.searchAssociations);

router.get("/", requireAuth, discoveryController.getAllDiscoveries);
router.post("/share", requireAuth, shareUpload.single("image"), discoveryController.shareDiscovery);
router.get("/interactions", requireAuth, discoveryController.getInteractionsBatch);
router.get("/:id/comments", requireAuth, discoveryController.getComments);
router.get("/:id/interactions", requireAuth, discoveryController.getInteractions);
router.get("/:id/incentives", requireAuth, require('../controllers/socialController').getDiscoveryIncentives);
router.post("/:id/comments", requireAuth, discoveryController.addComment);
router.put("/:id/mine", requireAuth, editUpload.single("image"), discoveryController.updateOwnDiscovery);
router.delete("/:id/mine", requireAuth, discoveryController.deleteOwnDiscovery);
router.get("/:id", requireAuth, discoveryController.getDiscoveryById);
router.post("/", requirePermission("canManageDiscoveries"), upload.single("image"), discoveryController.createDiscovery);
router.put("/:id", requirePermission("canManageDiscoveries"), upload.single("image"), discoveryController.updateDiscovery);
router.delete("/:id", requirePermission("canManageDiscoveries"), discoveryController.deleteDiscovery);

module.exports = router;
