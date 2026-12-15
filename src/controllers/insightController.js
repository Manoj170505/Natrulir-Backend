const prisma = require('../lib/prisma');

// Get all Insights (optionally filtered by type: "Gallery" | "Blog")
exports.getAllInsights = async (req, res) => {
  try {
    const { type } = req.query;
    const where = {};
    if (type && type !== 'All') {
      where.type = type;
    }

    const items = await prisma.insight.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      count: items.length,
      data: items
    });
  } catch (error) {
    console.error('Error fetching insights:', error);
    res.status(500).json({ success: false, message: 'Server error fetching insights', error: error.message });
  }
};

// Create Insight (Gallery item or Blog post)
exports.createInsight = async (req, res) => {
  try {
    const { type, title, subtitle, content, image, tag, published } = req.body;
    if (!type || !title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Type and title are required' });
    }

    const item = await prisma.insight.create({
      data: {
        type: type === 'Blog' ? 'Blog' : 'Gallery',
        title: title.trim(),
        subtitle: (subtitle || '').trim(),
        content: (content || '').trim(),
        image: (image || '').trim(),
        tag: (tag || '').trim(),
        published: published !== undefined ? Boolean(published) : true
      }
    });

    res.status(201).json({
      success: true,
      message: `${item.type} item created successfully`,
      data: item
    });
  } catch (error) {
    console.error('Error creating insight:', error);
    res.status(500).json({ success: false, message: 'Server error creating insight', error: error.message });
  }
};

// Update Insight
exports.updateInsight = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, title, subtitle, content, image, tag, published } = req.body;

    const updateData = {};
    if (type !== undefined) updateData.type = type === 'Blog' ? 'Blog' : 'Gallery';
    if (title !== undefined) updateData.title = title.trim();
    if (subtitle !== undefined) updateData.subtitle = subtitle.trim();
    if (content !== undefined) updateData.content = content.trim();
    if (image !== undefined) updateData.image = image.trim();
    if (tag !== undefined) updateData.tag = tag.trim();
    if (published !== undefined) updateData.published = Boolean(published);

    const updated = await prisma.insight.update({
      where: { id },
      data: updateData
    });

    res.json({
      success: true,
      message: 'Insight updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error updating insight:', error);
    res.status(500).json({ success: false, message: 'Server error updating insight', error: error.message });
  }
};

// Delete Insight
exports.deleteInsight = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.insight.delete({ where: { id } });
    res.json({ success: true, message: 'Insight deleted successfully' });
  } catch (error) {
    console.error('Error deleting insight:', error);
    res.status(500).json({ success: false, message: 'Server error deleting insight', error: error.message });
  }
};
