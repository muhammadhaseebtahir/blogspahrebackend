const stripHtml = require('./stripHtml');

module.exports = (content) => Math.max(1, Math.ceil(stripHtml(content).split(/\s+/).filter(Boolean).length / 200));
