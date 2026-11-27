const nearbyButton = document.getElementById('find-nearby');
const nearbyStatus = document.getElementById('nearby-status');
const nearbyResults = document.getElementById('nearby-results');
const mapSearch = document.getElementById('map-search');
const endpoints = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

function distanceKm(lat, lon, targetLat, targetLon) {
  const radians = Math.PI / 180;
  const a = Math.sin((targetLat - lat) * radians / 2) ** 2 +
    Math.cos(lat * radians) * Math.cos(targetLat * radians) *
    Math.sin((targetLon - lon) * radians / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

async function fetchWorkshops(lat, lon) {
  const area = 'around:16000,' + lat.toFixed(2) + ',' + lon.toFixed(2);
  const query = '[out:json][timeout:14];(' +
    'nwr(' + area + ')["mobile_phone:repair"="yes"];' +
    'nwr(' + area + ')["craft"="electronics_repair"]["electronics_repair"="phone"];' +
    'nwr(' + area + ')["shop"="mobile_phone"]["name"~"repair|ta.mir|remont|ремонт|servis|service",i]["mobile_phone:repair"!="no"];' +
    ');out center;';
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint + '?data=' + encodeURIComponent(query), {
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) continue;
      const data = await response.json();
      if (Array.isArray(data.elements)) return data.elements;
    } catch {
      // Use the second map endpoint when the first is unavailable.
    }
  }
  throw new Error('Xarita xizmati javob bermadi');
}

function append(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function renderWorkshop(shop) {
  const tags = shop.element.tags ?? {};
  const item = document.createElement('li');
  append(item, 'h3', tags['name:uz'] || tags.name || tags.operator || 'Telefon ta’mirlash ustaxonasi');
  const address = [tags['addr:street'], tags['addr:housenumber'], tags['addr:city']].filter(Boolean).join(', ');
  append(item, 'p', 'Taxminan ' + new Intl.NumberFormat('uz', {maximumFractionDigits: 1}).format(shop.distance) + ' km' + (address ? ' · ' + address : ''));
  append(item, 'p', 'Narx e’lon qilinmagan. Tarifni ustaxonadan so‘rang.');
  const links = append(item, 'div', '');
  links.className = 'shop-links';
  const map = append(links, 'a', 'Xaritada ko‘rish');
  map.href = 'https://www.openstreetmap.org/' + shop.element.type + '/' + shop.element.id;
  map.target = '_blank';
  map.rel = 'noopener noreferrer';
  const phone = (tags['contact:phone'] ?? tags.phone ?? '').split(';')[0].replace(/[^0-9+]/g, '');
  if (/^\+?[0-9]{7,15}$/.test(phone)) {
    append(links, 'a', 'Qo‘ng‘iroq qilish').href = 'tel:' + phone;
  }
  return item;
}

function findNearby() {
  if (nearbyButton.disabled) return;
  if (!navigator.geolocation) {
    nearbyStatus.textContent = 'Brauzeringiz joylashuvni aniqlay olmaydi. Xaritadan qidirish tugmasidan foydalaning.';
    return;
  }
  nearbyButton.disabled = true;
  nearbyResults.replaceChildren();
  nearbyStatus.textContent = 'Joylashuvga ruxsat kutilmoqda…';
  navigator.geolocation.getCurrentPosition(async ({coords}) => {
    const {latitude, longitude} = coords;
    nearbyStatus.textContent = 'Yaqin ustaxonalar qidirilmoqda…';
    mapSearch.href = 'https://www.google.com/maps/search/telefon+ta’mirlash/@' +
      latitude.toFixed(2) + ',' + longitude.toFixed(2) + ',13z';
    try {
      const elements = await fetchWorkshops(latitude, longitude);
      const shops = elements.map(element => {
        const {lat, lon} = element.center ?? element;
        return {element, distance: distanceKm(latitude, longitude, lat, lon)};
      }).filter(shop => shop.distance <= 15).sort((a, b) => a.distance - b.distance).slice(0, 12);
      nearbyResults.replaceChildren(...shops.map(renderWorkshop));
      nearbyStatus.textContent = shops.length
        ? shops.length + ' ta ustaxona topildi. Masofalar to‘g‘ri chiziq bo‘yicha.'
        : '15 km ichida xaritada belgilangan telefon ustaxonasi topilmadi. Xaritadan qidirib ko‘ring.';
    } catch {
      nearbyStatus.textContent = 'Ustaxonalar ro‘yxati yuklanmadi. Qayta urinib ko‘ring yoki xaritadan qidiring.';
    } finally {
      nearbyButton.disabled = false;
    }
  }, error => {
    nearbyStatus.textContent = error.code === 1
      ? 'Joylashuvga ruxsat berilmadi. Xaritadan qo‘lda qidirishingiz mumkin.'
      : 'Joylashuv aniqlanmadi. Qayta urinib ko‘ring yoki xaritadan qidiring.';
    nearbyButton.disabled = false;
  }, {enableHighAccuracy: false, timeout: 10000, maximumAge: 300000});
}

nearbyButton.addEventListener('click', findNearby);
document.getElementById('nearby-nav').addEventListener('click', findNearby);
