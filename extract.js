const puppeteer = require("puppeteer");
const fs = require("fs");

const hero_id = process.argv[2] ? parseInt(process.argv[2]) : 1;

if (!hero_id || hero_id < 1) {
  console.error("please provide a valid hero_id as argument");
  console.log("usage: node script.js <hero_id>");
  process.exit(1);
}

(async () => {
  const browser = await puppeteer.launch({ headless: false });
  const page = await browser.newPage();
  
  await page.setViewport({ 
    width: 1200, 
    height: 1800,
    deviceScaleFactor: 0.4
  });

  console.log(`🔄 Scraping hero ID: ${hero_id}`);

  try {
    await page.goto(
      `https://www.mobilelegends.com/academy/guide/detailrank?heroid=${hero_id}`,
      { waitUntil: "networkidle2", timeout: 30000 }
    );

    await page.evaluate(() => {
      const btn = document.querySelector('[data-node="2779484"]');
      if (btn) {
        btn.scrollIntoView();
        btn.click();
      }
    });

    await new Promise((resolve) => setTimeout(resolve, 1000));

    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let totalHeight = 0;
        const distance = 100;
        const timer = setInterval(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollBy(0, distance);
          totalHeight += distance;

          if (totalHeight >= scrollHeight) {
            clearInterval(timer);
            resolve();
          }
        }, 100);
      });
    });

    await new Promise((resolve) => setTimeout(resolve, 1000));

    const result = await page.evaluate((hero_id) => {
      const allNames = Array.from(document.querySelectorAll(".mt-2779554")).map(el => el.innerText.trim());
      const allScores = Array.from(document.querySelectorAll(".mt-2779580")).map(el => el.innerText.trim());

      const heroNames = [];
      const counterScores = [];

      allScores.forEach((score, index) => {
        if (score.includes("-") && allNames[index]) {
          let heroName = allNames[index];
          
          if (heroName === "Chang'e") {
            heroName = "Change";
          } else if (heroName === "Yi Sun-shin") {
            heroName = "Yi-Sun-Shin";
          }
          
          heroNames.push(heroName);
          const cleanScore = score.replace("-", "");
          counterScores.push(cleanScore);
        }
      });

      let mainHeroName = document.querySelector(".mt-2779441")?.innerText || null;
      if (mainHeroName === "Chang'e") {
        mainHeroName = "Change";
      } else if (mainHeroName === "Yi Sun-shin") {
        mainHeroName = "Yi-Sun-Shin";
      }

      return {
        heroid: hero_id,
        name: mainHeroName,
        role: "Unknown",
        lane: "Unknown", 
        herocounters: heroNames,
        counterscore: counterScores,
      };
    }, hero_id);

    const filename = `heroid_${hero_id}.json`;
    fs.writeFileSync(filename, JSON.stringify(result, null, 2));

  } catch (error) {
    console.error(`error scraping hero ID ${hero_id}:`, error.message);
  } finally {
    await browser.close();
  }
})();
