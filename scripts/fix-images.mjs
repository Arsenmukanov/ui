import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const filePath = path.join(__dirname, "../src/lib/birge-products.ts");
let c = fs.readFileSync(filePath, "utf8");

// Map product id → new unique Unsplash photo ID
const map = {
  // User-specified
  "pool_301": "1652538965005-4c071597f74c",  // Dyson Airwrap
  "pool_303": "1556821840-3a63f95609a7",     // Maison Margiela hoodie
  "pool_304": "1606813907291-d86efa9b94db",  // PS5
  "pool_311": "1578301978693-85fa9c0320b9",  // Nintendo Switch
  "game_03":  "1621259182978-f0931d79d344",  // Xbox Series X
  "elec_06":  "1588444837495-c6cfeb53f32d",  // AirPods Pro 2

  // TV & Audio — fix 8x photo-1545454675 / 5x photo-1593359677879
  "tv_03": "1601944179066-29786cb9d032",
  "tv_04": "1522094022140-0a29c2b0a2a3",
  "tv_05": "1504439468489-c8920d796a29",
  "tv_06": "1614624532983-4ce03382d63d",
  "tv_07": "1608043152269-423dbba4e7e1",
  "tv_08": "1487215078519-e21cc028cb29",
  "tv_09": "1543515048-f49fa5f45bba",
  "tv_10": "1585386959984-a4155224a1ad",
  "tv_11": "1554295405-abb8fd54f153",
  "tv_12": "1547658719-da2b51169166",
  "tv_13": "1579586337278-3befd40fd17a",
  "tv_14": "1558756520-3b50e48a2027",
  "tv_15": "1574169208507-e08da0a4df7a",

  // Home appliances — fix 7x photo-1558618666 and 7x photo-1510591509098
  "home_03": "1556909172-54557c7e4fb7",
  "home_04": "1584568694244-14fbdf83bd30",
  "home_05": "1626718563535-9deeb93e16d4",
  "home_06": "1592078615290-033ee584e267",
  "home_07": "1586586191586-1b02ad654f15",
  "home_08": "1527824404775-9bac2e0ef64a",
  "home_09": "1511042756891-3d2c6e3c4dd3",
  "home_10": "1544985361765-f7d2d1f3dd48",
  "home_11": "1518770660439-4636190af475",
  "home_12": "1534483509719-3feaee7c30da",
  "home_13": "1565461820899-42cf2cf9e0a1",
  "home_14": "1558618079-7c4f7a64e0ca",
  "home_15": "1600585152220-90363fe7e115",

  // Shoes — fix 7x photo-1542291026 + other dupes
  "shoe_03": "1606107557195-0e29a4b5b4aa",
  "shoe_06": "1510771463146-e5e0c535f8f5",
  "shoe_07": "1491553895911-0055eca6402d",
  "shoe_08": "1556906781-9a412961a28d",
  "shoe_09": "1543508282-6319a3e2621f",
  "shoe_11": "1512374382149-233c42b6a83b",
  "shoe_12": "1597045566677-8cf032ed6634",
  "shoe_13": "1525966222134-fcfa99b8ae77",
  "shoe_14": "1516478177764-9fe5bd7e9717",
  "shoe_15": "1608231387042-66d1773070a5",

  // Accessories — fix 6x bags + 3x sunglasses + 2x jewelry
  "acc_02": "1553062407-98eeb64c6a62",
  "acc_03": "1590874103328-eac38a683ce7",
  "acc_04": "1566150905458-1bf1fc113f0d",
  "acc_05": "1584917865442-de89df76afd3",
  "acc_07": "1473496169904-658ba7574b0d",
  "acc_08": "1511499767150-a48a237f0083",
  "acc_10": "1614104605479-0e8ada1b0f24",
  "acc_11": "1594534475808-b18fc33b045e",
  "acc_12": "1540127038-4b4d2c2012b7",
  "acc_13": "1416339306562-f3d12fefd36f",
  "acc_15": "1590156562745-5bfa9d5e5fdb",

  // Beauty — fix 2x duplicates
  "beauty_14": "1549057446-0c1dc3f3f543",
  "beauty_15": "1479690880722-2e63bcdb3f01",

  // Clothing — fix cloth_08 FoG duplicate
  "cloth_08": "1586790170083-2f9ceadc732d",

  // Gaming — fix game_13 Xbox Elite (dupe of game_06 DualSense)
  "game_13": "1580327344181-c1163234e5a0",
};

let fixed = 0;
let missed = 0;

for (const [productId, photoId] of Object.entries(map)) {
  // Find block: id: "PRODUCT_ID" ... image: "https://...photo-OLDID?..."
  // Using a multiline approach: find the id, then find the next image: line within ~10 lines
  const idPattern = new RegExp(
    '(id:\\s*["\']' + productId.replace(/[-]/g, '[-]') + '["\'][\\s\\S]{0,400}?image:\\s*["\'])https://images\\.unsplash\\.com/photo-[a-zA-Z0-9_-]+(?:\\?[^"\']*)?(["\'])',
  );
  const newUrl = `https://images.unsplash.com/photo-${photoId}?w=800&q=85&fit=crop`;
  const replaced = c.replace(idPattern, (_, before, quote) => `${before}${newUrl}${quote}`);
  if (replaced !== c) {
    c = replaced;
    fixed++;
    process.stdout.write(`✓ ${productId}\n`);
  } else {
    missed++;
    process.stdout.write(`✗ MISSED: ${productId}\n`);
  }
}

fs.writeFileSync(filePath, c);

// Count unique images after
const images = [...c.matchAll(/photo-[a-zA-Z0-9_-]+/g)].map(m => m[0]);
const unique = new Set(images).size;
console.log(`\nFixed: ${fixed}, Missed: ${missed}`);
console.log(`Total images: ${images.length}, Unique: ${unique}, Remaining dupes: ${images.length - unique}`);
