# 📋 PIXME Copy Documentation

This folder contains all copywriting materials and documentation for the PIXME project.

## 📁 Folder Structure

```
docs/copy/
├── README.md                          # This file
├── PIXME-Landing-Page-Copy.md         # Complete landing page copy document  
├── home-json-implementation.json      # Ready-to-use JSON for implementation
├── alternatives/                      # Alternative copy variations
│   ├── headlines-ab-test.md          # Headline variations for A/B testing
│   └── cta-variations.md             # CTA button text alternatives  
├── guidelines/                        # Brand and copy guidelines
│   ├── brand-voice.md                # Brand voice and tone guidelines
│   └── localization-pt-BR.md         # Brazilian Portuguese guidelines
└── archive/                          # Old versions and rejected copy
    └── original-splitpro-copy.json   # Original copy before PIXME rebrand
```

## 🎯 Current Status

- **Landing Page Copy**: ✅ Complete - Ready for review
- **App Internal Copy**: ⏳ In progress (using existing translations)
- **Marketing Materials**: ⏳ Planned
- **Error Messages**: ⏳ Planned

## 📝 How to Use This Documentation

### For Developers
1. Use `home-json-implementation.json` to replace current `/public/locales/pt/home.json`
2. Update React components to use new copy keys
3. Remove any language switching functionality  
4. Test all copy displays correctly on mobile/desktop

### For Designers  
1. Review `PIXME-Landing-Page-Copy.md` for content structure
2. Create visual hierarchy based on copy sections
3. Ensure mobile-first design for readability
4. Incorporate trust elements (Optivoo branding, security badges)

### For Marketing Team
1. Review brand voice alignment in `guidelines/brand-voice.md`
2. Approve messaging strategy and key pillars
3. Plan A/B testing using `alternatives/` variations
4. Set up conversion tracking for copy performance

### For Product Team
1. Validate copy addresses user pain points
2. Ensure technical accuracy of feature descriptions
3. Review FAQ section for common user questions
4. Approve overall messaging strategy

## 🔄 Update Process

1. **Make Changes**: Edit source files in this directory
2. **Update Version**: Increment version number in main copy document  
3. **Team Review**: Get approval from relevant stakeholders
4. **Implement**: Update actual app files
5. **Test**: Verify changes work correctly
6. **Archive**: Move old versions to `archive/` folder

## 📊 Copy Performance Tracking

### Key Metrics to Monitor
- Homepage conversion rate
- Scroll depth and engagement
- FAQ section interaction
- CTA click-through rates
- Mobile vs desktop performance

### A/B Testing Queue
1. **Headlines**: Test emotional vs functional approaches
2. **CTAs**: Test action words vs benefit-focused
3. **Social Proof**: Test with/without Optivoo branding prominence
4. **Problem Section**: Test pain points vs benefits first

## ❓ Questions & Support

**Copy Strategy**: Product Team  
**Implementation**: Development Team  
**Brand Alignment**: Marketing Team  
**Technical Questions**: Development Team

## 📚 Related Documentation

- [PRD-PIXME.md](/PRD-PIXME.md) - Product requirements and strategy
- [Brand Guidelines] - Visual identity and brand standards  
- [Technical Documentation] - Implementation specifications

---

**Last Updated**: 2025-01-18  
**Maintainer**: Product Team  
**Review Cycle**: Monthly or as needed for major updates
