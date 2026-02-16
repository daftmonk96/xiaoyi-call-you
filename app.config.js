/** 覆盖 app.json 中不存在的 icon/splash 路径，避免 "Unable to resolve asset"；正式发布前请放入 assets/icon.png 并改回 app.json */
const base = require('./app.json').expo;
const fallbackImage = './assets/images/backgrounds/dial-home.jpg';
module.exports = {
  expo: {
    ...base,
    icon: fallbackImage,
    splash: { ...base.splash, image: fallbackImage },
  },
};
