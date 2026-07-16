/**
 * src/utils/seedData.js
 * Populates MongoDB with realistic demo data.
 * Run with: npm run seed
 */

require("dotenv").config();
const mongoose  = require("mongoose");
const Satellite = require("../models/Satellite");
const Debris    = require("../models/Debris");
const Alert     = require("../models/Alert");
const logger    = require("./logger");

const SATELLITES = [
  { satelliteId:"SAT-ALPHA-7", name:"Alpha Seven",   status:"Active",      position:{latitude:28.61,longitude:77.20,altitude:550},  orbit:{velocity:7.66,inclination:51.6,period:95.6,eccentricity:.0003,apogee:556,perigee:544},  health:{overall:98,power:99,comms:97,thermal:98,propulsion:99,payload:97}, signal:-87, fuelLevel:72, launchedAt:new Date("2023-03-15") },
  { satelliteId:"SAT-BETA-3",  name:"Beta Three",    status:"Active",      position:{latitude:-12.5,longitude:102.3,altitude:480}, orbit:{velocity:7.81,inclination:45.0,period:93.1,eccentricity:.0001,apogee:485,perigee:475},  health:{overall:91,power:93,comms:89,thermal:92,propulsion:90,payload:91}, signal:-92, fuelLevel:55, launchedAt:new Date("2022-11-08") },
  { satelliteId:"SAT-GAMMA-1", name:"Gamma One",     status:"Active",      position:{latitude:45.2,longitude:-30.8,altitude:620},  orbit:{velocity:7.52,inclination:63.4,period:97.2,eccentricity:.0005,apogee:628,perigee:612},  health:{overall:76,power:80,comms:74,thermal:77,propulsion:75,payload:76}, signal:-95, fuelLevel:88, launchedAt:new Date("2024-01-22") },
  { satelliteId:"SAT-DELTA-9", name:"Delta Nine",    status:"Maintenance", position:{latitude:0,longitude:0,altitude:510},          orbit:{velocity:0,inclination:28.5,period:94.5,eccentricity:.0002,apogee:515,perigee:505},      health:{overall:34,power:40,comms:20,thermal:38,propulsion:10,payload:30}, signal:-110, fuelLevel:21, launchedAt:new Date("2021-06-30") },
  { satelliteId:"SAT-ECHO-2",  name:"Echo Two",      status:"Active",      position:{latitude:60.1,longitude:15.7,altitude:590},   orbit:{velocity:7.60,inclination:97.8,period:96.4,eccentricity:.0002,apogee:596,perigee:584},  health:{overall:95,power:96,comms:94,thermal:95,propulsion:96,payload:94}, signal:-88, fuelLevel:63, launchedAt:new Date("2023-08-10") },
  { satelliteId:"SAT-FOXT-5",  name:"Foxtrot Five",  status:"Offline",     position:{latitude:0,longitude:0,altitude:0},            orbit:{velocity:0,inclination:0,period:0,eccentricity:0,apogee:0,perigee:0},                    health:{overall:0,power:0,comms:0,thermal:0,propulsion:0,payload:0},       signal:0,   fuelLevel:0,  launchedAt:new Date("2020-02-14") },
];

const DEBRIS = [
  { debrisId:"DEBRIS-4521", size:"Large",  riskLevel:"High",   position:{latitude:29.0, longitude:77.5, altitude:548}, velocity:{speed:7.68,direction:180}, closestApproachKm:2.4,  origin:"Fengyun-1C",  detectedAt:new Date("2025-01-10") },
  { debrisId:"DEBRIS-3102", size:"Medium", riskLevel:"Medium", position:{latitude:-13,  longitude:103,  altitude:512}, velocity:{speed:7.75,direction:200}, closestApproachKm:18.2, origin:"BREEZE-M",    detectedAt:new Date("2024-11-22") },
  { debrisId:"DEBRIS-7890", size:"Small",  riskLevel:"Low",    position:{latitude:46,   longitude:-31,  altitude:630}, velocity:{speed:7.49,direction:90},  closestApproachKm:42.7, origin:"Unknown",     detectedAt:new Date("2025-03-05") },
  { debrisId:"DEBRIS-2244", size:"Large",  riskLevel:"High",   position:{latitude:-14,  longitude:104,  altitude:503}, velocity:{speed:7.77,direction:220}, closestApproachKm:5.9,  origin:"Cosmos 2251", detectedAt:new Date("2024-09-14") },
  { debrisId:"DEBRIS-5567", size:"Medium", riskLevel:"Medium", position:{latitude:61,   longitude:16,   altitude:571}, velocity:{speed:7.63,direction:45},  closestApproachKm:29.1, origin:"Iridium 33",  detectedAt:new Date("2025-02-18") },
  { debrisId:"DEBRIS-8801", size:"Small",  riskLevel:"Low",    position:{latitude:70,   longitude:100,  altitude:688}, velocity:{speed:7.42,direction:310}, closestApproachKm:91.3, origin:"Unknown",     detectedAt:new Date("2025-04-01") },
  { debrisId:"DEBRIS-1199", size:"Large",  riskLevel:"High",   position:{latitude:30,   longitude:78,   altitude:521}, velocity:{speed:7.72,direction:165}, closestApproachKm:3.8,  origin:"SPOT-1",      detectedAt:new Date("2024-12-07") },
];

const ALERTS = [
  { alertId:"ALERT-A001", title:"Potential Collision Detected",  message:"SAT-ALPHA-7 may collide with DEBRIS-4521. ETA: 8 min.", severity:"High",   category:"Collision",   collision:{etaSeconds:514,probability:14.2,distanceKm:2.4} },
  { alertId:"ALERT-A002", title:"Signal Anomaly Detected",       message:"SAT-DELTA-9 signal lost for 30+ minutes.",              severity:"High",   category:"Signal" },
  { alertId:"ALERT-A003", title:"Debris Approaching Orbit",      message:"DEBRIS-4521 approaching SAT-ALPHA-7 orbit. 18.2 km.",   severity:"Medium", category:"Collision",   collision:{etaSeconds:1330,probability:3.1,distanceKm:18.2} },
  { alertId:"ALERT-A004", title:"Satellite Maintenance Due",     message:"SAT-BETA-3 scheduled maintenance overdue.",              severity:"Low",    category:"Maintenance" },
  { alertId:"ALERT-A005", title:"Fuel Level Warning",            message:"SAT-DELTA-9 fuel below 25% threshold.",                 severity:"Medium", category:"Fuel" },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    logger.info("Connected to MongoDB for seeding");

    // Clear existing data
    await Promise.all([
      Satellite.deleteMany({}),
      Debris.deleteMany({}),
      Alert.deleteMany({}),
    ]);
    logger.info("Existing data cleared");

    // Insert fresh data
    const [sats, deb, alerts] = await Promise.all([
      Satellite.insertMany(SATELLITES),
      Debris.insertMany(DEBRIS),
      Alert.insertMany(ALERTS),
    ]);

    logger.info(`✅ Seeded: ${sats.length} satellites, ${deb.length} debris, ${alerts.length} alerts`);
  } catch (err) {
    logger.error(`Seed failed: ${err.message}`);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

seed();