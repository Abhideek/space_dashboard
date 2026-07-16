/**
 * src/controllers/alertController.js
 */
const alertService = require("../services/alertService");

const getAlerts      = async (req, res, next) => { try { res.json({ success:true, data: await alertService.getAlerts(req.query) }); } catch(e){next(e);} };
const getAlertById   = async (req, res, next) => { try { res.json({ success:true, data: await alertService.getAlertById(req.params.id) }); } catch(e){next(e);} };
const createAlert    = async (req, res, next) => { try { res.status(201).json({ success:true, data: await alertService.createAlert(req.body) }); } catch(e){next(e);} };
const acknowledgeAlert = async (req, res, next) => { try { res.json({ success:true, data: await alertService.acknowledgeAlert(req.params.id, req.body.username) }); } catch(e){next(e);} };
const resolveAlert   = async (req, res, next) => { try { res.json({ success:true, data: await alertService.resolveAlert(req.params.id) }); } catch(e){next(e);} };
const getStats       = async (req, res, next) => { try { res.json({ success:true, data: await alertService.getAlertStats() }); } catch(e){next(e);} };

module.exports = { getAlerts, getAlertById, createAlert, acknowledgeAlert, resolveAlert, getStats };