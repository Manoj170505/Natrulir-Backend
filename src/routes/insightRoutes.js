const express = require('express');
const router = express.Router();
const insightController = require('../controllers/insightController');

router.get('/', insightController.getAllInsights);
router.post('/', insightController.createInsight);
router.put('/:id', insightController.updateInsight);
router.delete('/:id', insightController.deleteInsight);

module.exports = router;
