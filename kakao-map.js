/* Kakao Maps layers for the Toilet SOS share page. */
const KoreaMap = (() => {
  let api, map, loading;
  let places = [], route = [], arrows = [], leaders = [];
  let pins = [], routePoints = [], destination = null;
  const mapElement = () => document.getElementById('streetMap');
  const coord = ([lat, lng]) => new api.LatLng(lat, lng);
  const remove = layers => { layers.forEach(layer => layer.setMap(null)); return []; };
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const toPixel = point => map.getProjection().containerPointFromCoords(coord(point));
  const fromPixel = point => map.getProjection().coordsFromContainerPoint(new api.Point(point.x, point.y));

  function init(center) {
    if (!loading) loading = (async () => {
      const response = await fetch('/api/config');
      if (!response.ok) throw Error('configuration');
      const {javascriptKey} = await response.json();
      if (!javascriptKey) throw Error('key_missing');
      const src = new URL('https://dapi.kakao.com/v2/maps/sdk.js');
      src.searchParams.set('appkey', javascriptKey);
      src.searchParams.set('autoload', 'false');
      src.searchParams.set('libraries', 'services');
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src.href;
        script.onload = () => window.kakao?.maps?.load ? window.kakao.maps.load(resolve) : reject(Error('sdk'));
        script.onerror = () => reject(Error('sdk'));
        document.head.append(script);
        setTimeout(() => reject(Error('sdk_timeout')), 10000);
      });
      api = window.kakao.maps;
      map = new api.Map(mapElement(), {center: coord(center), level: 5, scrollwheel: false});
      map.addControl(new api.ZoomControl(), api.ControlPosition.RIGHT);
      api.event.addListener(map, 'idle', () => { arrangePins(); drawArrows(); });
    })().catch(error => { loading = null; throw error; });
    return loading;
  }

  async function searchPlaces(query, center, radius) {
    await init(center);
    return new Promise((resolve, reject) => {
      const service = new api.services.Places();
      service.keywordSearch(query, (results, status) => {
        if (status === api.services.Status.OK) resolve(results);
        else if (status === api.services.Status.ZERO_RESULT) resolve([]);
        else reject(Error('place_search'));
      }, {location: coord(center), radius});
    });
  }

  function fit(points) {
    const bounds = new api.LatLngBounds();
    points.forEach(point => bounds.extend(coord(point)));
    if (points.every(point => point[0] === points[0][0] && point[1] === points[0][1])) {
      map.setCenter(coord(points[0]));
      map.setLevel(5);
      return;
    }
    map.setBounds(bounds, 40, 32, 40, 32);
    if (map.getLevel() < 2) map.setLevel(2);
  }

  function overlay(position, element, zIndex, clickable = false) {
    return new api.CustomOverlay({map, position, content: element, xAnchor: .5, yAnchor: .5, clickable, zIndex});
  }

  function drawLine(points, options) {
    return new api.Polyline({map, path: points, strokeOpacity: 1, ...options});
  }

  function arrangePins() {
    leaders = remove(leaders);
    const used = [];
    const {clientWidth: width, clientHeight: height} = mapElement();
    if (!width || !height) return;
    for (const pin of pins) {
      const anchor = toPixel(pin.point);
      const radius = pin.size / 2;
      if (anchor.x < 0 || anchor.x > width || anchor.y < 0 || anchor.y > height) {
        pin.overlay.setPosition(coord(pin.point));
        continue;
      }
      const fits = point => point.x >= radius && point.y >= radius && point.x <= width - radius &&
        point.y <= height - radius && used.every(other => distance(point, other.point) >= radius + other.radius + 3);
      let display = anchor;
      if (!fits(anchor)) {
        const candidates = [12, 24, 36, 48, 60, 72].flatMap(offset =>
          Array.from({length: 12}, (_, index) => {
            const angle = index * Math.PI / 6;
            return {x: anchor.x + offset * Math.cos(angle), y: anchor.y + offset * Math.sin(angle)};
          }));
        display = candidates.find(fits) || anchor;
      }
      used.push({radius, point: display});
      const position = fromPixel(display);
      pin.overlay.setPosition(position);
      if (display !== anchor && !routePoints.length) leaders.push(drawLine([coord(pin.point), position], {
        strokeWeight: 1.5, strokeColor: '#305995', zIndex: 3,
      }));
    }
  }

  function addArrow(point, angle, arrival = false) {
    const element = document.createElement('span');
    element.className = arrival ? 'walk-arrow arrival-arrow' : 'walk-arrow';
    element.setAttribute('aria-hidden', 'true');
    element.style.pointerEvents = 'none';
    const arrow = element.appendChild(document.createElement('span'));
    arrow.textContent = '➜';
    arrow.style.transform = 'rotate(' + angle + 'rad)';
    arrows.push(overlay(fromPixel(point), element, arrival ? 16 : 15));
  }

  function drawArrows() {
    arrows = remove(arrows);
    const points = routePoints.map(toPixel);
    if (!points.length || !destination) return;
    const segments = [];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], length = distance(a, b);
      if (!length) continue;
      segments.push({a, b, length, offset: total});
      total += length;
    }
    const end = points[points.length - 1];
    const wc = toPixel(destination);
    // When the route ends at the WC, use the direction of the final approach.
    let approach = end;
    for (let i = points.length - 2; i >= 0 && distance(approach, wc) < 2; i--) approach = points[i];
    const angle = Math.atan2(wc.y - approach.y, wc.x - approach.x);
    const gap = Math.max(32, distance(end, wc));
    const arrivalPoint = {x: wc.x - gap * Math.cos(angle), y: wc.y - gap * Math.sin(angle)};
    addArrow(arrivalPoint, angle, true);
    if (!total) return;
    const count = Math.max(1, Math.min(16, Math.floor(total / 58)));
    for (let i = 1; i <= count; i++) {
      const offset = total * i / (count + 1);
      const {a, b, length, offset: start} = segments.find(segment => offset <= segment.offset + segment.length);
      const ratio = (offset - start) / length;
      const point = {x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio};
      if (distance(point, arrivalPoint) < 25) continue;
      addArrow(point, Math.atan2(b.y - a.y, b.x - a.x));
    }
  }

  return {
    init, searchPlaces,
    show(center, shown, onSelect, metersLabel, origin, reframe, focusOnPlace) {
      map.relayout();
      places = remove(places);
      pins = [];
      for (const radius of [500, 250]) {
        places.push(new api.Circle({
          map, center: coord(center), radius, strokeWeight: 1, strokeColor: '#4385dd',
          strokeOpacity: .85, fillColor: '#79b7ff', fillOpacity: .06, zIndex: 2,
        }));
      }
      const centerDot = document.createElement('span');
      centerDot.className = focusOnPlace ? 'reference-pin selected-place-pin' : 'reference-pin';
      centerDot.title = origin;
      centerDot.setAttribute('role', 'img');
      centerDot.setAttribute('aria-label', origin);
      places.push(overlay(coord(center), centerDot, focusOnPlace ? 12 : 6));
      shown.forEach(({place, point, distance}, index) => {
        const marker = document.createElement('button');
        marker.type = 'button';
        marker.className = 'wc-badge' + (index === 0 ? ' first-pin' : '');
        marker.textContent = String(index + 1);
        marker.title = place.name;
        marker.setAttribute('aria-label', place.name + ' · ' + metersLabel(distance));
        marker.onclick = () => onSelect(place);
        const item = overlay(coord(point), marker, index === 0 ? 11 : 10, true);
        places.push(item);
        pins.push({overlay: item, point, size: index === 0 ? 38 : 34});
      });
      if (reframe && focusOnPlace) {
        map.setLevel(4);
        map.setCenter(coord(center));
      } else if (reframe) {
        fit([center, ...shown.map(item => item.point)]);
      }
      arrangePins();
    },
    walk(start, end, points) {
      routePoints = points;
      destination = end;
      const path = points.map(coord);
      route.push(drawLine(path, {strokeColor: '#fff', strokeWeight: 9, zIndex: 7}));
      route.push(drawLine(path, {strokeColor: '#176be0', strokeWeight: 5, zIndex: 8}));
      const endPin = document.createElement('span');
      endPin.className = 'route-end';
      endPin.textContent = 'WC';
      route.push(overlay(coord(end), endPin, 14));
      mapElement().classList.add('is-routing');
      fit([start, ...points, end]);
      arrangePins();
      drawArrows();
    },
    clearRoute() {
      destination = null;
      routePoints = [];
      route = remove(route);
      arrows = remove(arrows);
      mapElement().classList.remove('is-routing');
    },
  };
})();
