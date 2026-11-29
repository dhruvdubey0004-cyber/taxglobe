const mongoose = require('mongoose');

const calculatorRulesSchema = new mongoose.Schema({
  defaultWhtRate: { type: Number, default: 20 },   // %
  dtaaRate: { type: Number, default: 10 },          // %
  gstRate: { type: Number, default: 18 },           // %
  notes: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now },
  updatedBy: { type: String, default: 'Admin' },
});

module.exports = mongoose.model('CalculatorRules', calculatorRulesSchema, 'calculator_rules');
