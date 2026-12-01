const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// pdf.js est embarqué comme ressource texte (assets/lecteur/*.txt), chargée par le lecteur de livres.
config.resolver.assetExts.push('txt');

module.exports = config;
