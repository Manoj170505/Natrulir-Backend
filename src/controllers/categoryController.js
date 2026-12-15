const prisma = require('../lib/prisma');

const DEFAULT_CATEGORIES = [
  // Segment 1: Microgreens
  {
    name: 'Fresh Greens',
    slug: 'fresh-greens',
    segment: 'Microgreens',
    description: 'Freshly harvested living microgreens grown naturally for everyday kitchens.',
    image: '',
    isPrioritized: true,
    priorityOrder: 1
  },
  {
    name: 'Growing Kit',
    slug: 'growing-kit',
    segment: 'Microgreens',
    description: 'Complete home microgreens growing kits ready for easy indoor cultivation.',
    image: '',
    isPrioritized: true,
    priorityOrder: 2
  },
  {
    name: 'Seeds',
    slug: 'seeds',
    segment: 'Microgreens',
    description: 'High-germination untreated microgreen seeds.',
    image: '',
    isPrioritized: true,
    priorityOrder: 3
  },
  {
    name: 'Trays & Medium',
    slug: 'trays-medium',
    segment: 'Microgreens',
    description: 'Reusable growing trays and organic growing mediums.',
    image: '',
    isPrioritized: false,
    priorityOrder: 4
  },
  {
    name: 'Workshop',
    slug: 'workshop',
    segment: 'Microgreens',
    description: 'Hands-on training and guided workshops on growing microgreens.',
    image: '',
    isPrioritized: false,
    priorityOrder: 5
  },
  {
    name: 'Subscription Plan',
    slug: 'subscription-plan',
    segment: 'Microgreens',
    description: 'Recurring weekly and monthly fresh microgreen delivery plans.',
    image: '',
    isPrioritized: false,
    priorityOrder: 6
  },
  {
    name: 'Dried Greens',
    slug: 'dried-greens',
    segment: 'Microgreens',
    description: 'Gently dehydrated microgreens and nutrient-rich green powders.',
    image: '',
    isPrioritized: false,
    priorityOrder: 7
  },
  // Segment 2: Food Products
  {
    name: 'Vegetables and fruits',
    slug: 'vegetables-and-fruits',
    segment: 'Food Products',
    description: 'Farm-fresh seasonal vegetables and fruits.',
    image: '',
    isPrioritized: true,
    priorityOrder: 8
  },
  {
    name: 'Dried fruits & vegetables',
    slug: 'dried-fruits-vegetables',
    segment: 'Food Products',
    description: 'Naturally dried fruits and vegetables with no artificial preservatives.',
    image: '',
    isPrioritized: false,
    priorityOrder: 9
  },
  {
    name: 'Healthy Snacks',
    slug: 'healthy-snacks',
    segment: 'Food Products',
    description: 'Wholesome, minimally processed daily snacks.',
    image: '',
    isPrioritized: false,
    priorityOrder: 10
  },
  {
    name: 'Oil varieties',
    slug: 'oil-varieties',
    segment: 'Food Products',
    description: 'Traditional cold-pressed and pure culinary oil varieties.',
    image: '',
    isPrioritized: false,
    priorityOrder: 11
  },
  {
    name: 'Dairy and poultry',
    slug: 'dairy-and-poultry',
    segment: 'Food Products',
    description: 'Farm-sourced dairy and poultry essentials.',
    image: '',
    isPrioritized: false,
    priorityOrder: 12
  }
];

const toSlug = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const ensureDefaultCategories = async () => {
  try {
    const count = await prisma.category.count();
    if (count > 0) return;

    for (const cat of DEFAULT_CATEGORIES) {
      await prisma.category.create({ data: cat });
    }
  } catch (err) {
    console.error('Error ensuring default categories:', err.message);
  }
};

exports.DEFAULT_CATEGORIES = DEFAULT_CATEGORIES;
exports.ensureDefaultCategories = ensureDefaultCategories;

// Get all categories sorted by priorityOrder, with product counts
exports.getAllCategories = async (req, res) => {
  try {
    await ensureDefaultCategories();

    const [categories, products] = await Promise.all([
      prisma.category.findMany({
        orderBy: [{ isPrioritized: 'desc' }, { priorityOrder: 'asc' }, { name: 'asc' }]
      }),
      prisma.product.findMany({ select: { category: true } })
    ]);

    const countMap = {};
    for (const p of products) {
      const key = p.category || '';
      countMap[key] = (countMap[key] || 0) + 1;
    }

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap[cat.name] || 0
    }));

    res.json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ success: false, message: 'Server error fetching categories', error: error.message });
  }
};

// Create category (Admin)
exports.createCategory = async (req, res) => {
  try {
    const { name, segment, description, image, isPrioritized, priorityOrder } = req.body;
    const trimmedName = (name || '').trim();

    if (!trimmedName) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const slug = toSlug(trimmedName);
    const existing = await prisma.category.findFirst({
      where: {
        OR: [{ name: trimmedName }, { slug }]
      }
    });

    if (existing) {
      return res.status(400).json({ success: false, message: `Category "${trimmedName}" already exists` });
    }

    const total = await prisma.category.count();
    const newCategory = await prisma.category.create({
      data: {
        name: trimmedName,
        slug,
        segment: (segment || 'Microgreens').trim(),
        description: (description || '').trim(),
        image: (image || '').trim(),
        isPrioritized: Boolean(isPrioritized),
        priorityOrder: priorityOrder !== undefined && priorityOrder !== '' ? parseInt(priorityOrder, 10) : total + 1
      }
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: { ...newCategory, productCount: 0 }
    });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ success: false, message: 'Server error creating category', error: error.message });
  }
};

// Update category (Admin)
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, segment, description, image, isPrioritized, priorityOrder } = req.body;

    const current = await prisma.category.findUnique({ where: { id } });
    if (!current) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const updateData = {};
    if (name !== undefined && name.trim()) {
      updateData.name = name.trim();
      updateData.slug = toSlug(name.trim());
    }
    if (segment !== undefined && segment.trim()) updateData.segment = segment.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (image !== undefined) updateData.image = image.trim();
    if (isPrioritized !== undefined) updateData.isPrioritized = Boolean(isPrioritized);
    if (priorityOrder !== undefined && priorityOrder !== '') {
      updateData.priorityOrder = parseInt(priorityOrder, 10);
    }

    const updated = await prisma.category.update({
      where: { id },
      data: updateData
    });

    if (updateData.name && updateData.name !== current.name) {
      await prisma.product.updateMany({
        where: { category: current.name },
        data: { category: updateData.name }
      });
    }

    const productCount = await prisma.product.count({ where: { category: updated.name } });

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: { ...updated, productCount }
    });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ success: false, message: 'Server error updating category', error: error.message });
  }
};

// Fast priority toggle / reorder (Admin)
exports.updateCategoryPriority = async (req, res) => {
  try {
    const { id } = req.params;
    const { isPrioritized, priorityOrder } = req.body;

    const updateData = {};
    if (isPrioritized !== undefined) updateData.isPrioritized = Boolean(isPrioritized);
    if (priorityOrder !== undefined) updateData.priorityOrder = parseInt(priorityOrder, 10);

    const updated = await prisma.category.update({
      where: { id },
      data: updateData
    });

    const productCount = await prisma.product.count({ where: { category: updated.name } });

    res.json({
      success: true,
      message: 'Category priority updated',
      data: { ...updated, productCount }
    });
  } catch (error) {
    console.error('Error updating category priority:', error);
    res.status(500).json({ success: false, message: 'Server error updating category priority', error: error.message });
  }
};

// Delete category (Admin)
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const force = req.query.force === 'true';

    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const linkedProducts = await prisma.product.count({ where: { category: category.name } });
    if (linkedProducts > 0 && !force) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${category.name}" while ${linkedProducts} product(s) are assigned to it. Reassign those products first.`
      });
    }

    await prisma.category.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ success: false, message: 'Server error deleting category', error: error.message });
  }
};
