"""Run the Kakao preview on loopback. REST credentials stay in the server."""
import argparse
import hashlib
import json
import math
import os
import re
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DOWNLOADS = Path.home() / 'Downloads'
JS_NAMES = ('KAKAO_JAVASCRIPT_KEY', 'KAKAO_JS_KEY', 'KAKAO_JAVASCRIPT_APP_KEY', 'KAKAO_JS_APP_KEY', 'VITE_KAKAO_JAVASCRIPT_KEY', 'VITE_KAKAO_JS_KEY')
REST_NAMES = ('KAKAO_REST_API_KEY', 'KAKAO_REST_KEY')


def env_values(text):
    return {key: value.strip().strip('"\'') for key, value in re.findall(
        r'(?m)^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z_0-9]*)[ \t]*=[ \t]*([^\r\n]*)', text)}


def read_env(path):
    if not path.is_file():
        return {}
    content = path.read_bytes()
    encoding = 'utf-16' if content.startswith((b'\xff\xfe', b'\xfe\xff')) else 'utf-8-sig'
    return env_values(content.decode(encoding, errors='replace'))


def get_keys(explicit=None):
    paths = [DOWNLOADS / 'myeongdong (1)' / '.env', ROOT.parent.parent / '.env', ROOT.parent / '.env', ROOT / '.env']
    values = {}
    for path in paths:
        values.update(read_env(path))
    values.update(os.environ)
    linked = values.get('TOILET_SOS_ENV_FILE')
    if explicit or linked:
        values.update(read_env(explicit or Path(linked)))
    javascript = next((values[name] for name in JS_NAMES if values.get(name)), '')
    rest = next((values[name] for name in REST_NAMES if values.get(name)), '')
    if not rest:
        try:
            with zipfile.ZipFile(DOWNLOADS / 'myeongdong.zip', metadata_encoding='cp949') as archive:
                rest = env_values(archive.read('.env').decode('utf-8-sig')).get(REST_NAMES[0], '')
        except (OSError, KeyError, zipfile.BadZipFile):
            pass
    return javascript, rest


def kakao_walk(rest, start, end, accessible):
    params = dict(start_y=start[0], start_x=start[1], end_y=end[0], end_x=end[1],
                  input_coord='WGS84', output_coord='WGS84',
                  route_mode='ACCESSIBLE' if accessible else 'BROAD_FIRST')
    request = urllib.request.Request(
        'https://dapi.kakao.com/v2/routing/walk?' + urllib.parse.urlencode(params),
        headers={'Authorization': 'KakaoAK ' + rest, 'Accept': 'application/json'},
    )
    with urllib.request.urlopen(request, timeout=9) as response:
        result = json.load(response)
    if result['status'] != 'OK':
        return None
    route = result['route']
    steps = [step for leg in route['legs'] for step in leg['steps']]
    points = []
    for step in steps:
        for lng, lat in step.get('path', {}).get('points', []):
            point = [lat, lng]
            if not points or points[-1] != point:
                points.append(point)
    if len(points) < 2:
        return None
    return {
        'points': points, 'distance': route['properties']['totalDistance'], 'duration': route['properties']['totalTime'],
        'steps': [step['properties']['guidance'] for step in steps if step.get('properties', {}).get('guidance')],
    }


def kakao_drive(rest, start, end):
    params = dict(origin=f'{start[1]},{start[0]}', destination=f'{end[1]},{end[0]}', summary='false')
    request = urllib.request.Request(
        'https://apis-navi.kakaomobility.com/v1/directions?' + urllib.parse.urlencode(params),
        headers={'Authorization': 'KakaoAK ' + rest, 'Accept': 'application/json'},
    )
    with urllib.request.urlopen(request, timeout=9) as response:
        result = json.load(response)
    route = next((route for route in result['routes'] if route['result_code'] == 0), None)
    if route is None:
        return None
    points, steps = [], []
    for section in route['sections']:
        for road in section['roads']:
            xy = iter(road['vertexes'])
            for lng, lat in zip(xy, xy, strict=True):
                point = [lat, lng]
                if not points or points[-1] != point:
                    points.append(point)
        steps.extend(guide['guidance'] for guide in section.get('guides', []) if guide.get('guidance'))
    if len(points) < 2:
        return None
    summary = route['summary']
    return dict(points=points, distance=summary['distance'], duration=summary['duration'], steps=steps)


class Handler(BaseHTTPRequestHandler):
    explicit_env = None

    def log_message(self, *_args):
        pass

    def respond(self, status, kind, body):
        self.send_response(status)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def json(self, status, result):
        self.respond(status, 'application/json; charset=utf-8', json.dumps(result, ensure_ascii=False).encode())

    def do_GET(self):
        path = urllib.parse.urlsplit(self.path).path
        if path == '/api/config':
            javascript, rest = get_keys(self.explicit_env)
            self.json(200, {'javascriptKey': javascript, 'routingConfigured': bool(rest)})
            return
        files = {
            '/': ('index.html', 'text/html; charset=utf-8'),
            '/index.html': ('index.html', 'text/html; charset=utf-8'),
            '/kakao-map.js': ('kakao-map.js', 'text/javascript; charset=utf-8'),
            '/phrasebook.js': ('phrasebook.js', 'text/javascript; charset=utf-8'),
            '/facility-translations.js': ('facility-translations.js', 'text/javascript; charset=utf-8'),
        }
        if path == '/sw.js':
            manifest = {
                url: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()
                for url, (name, _) in files.items() if url != '/index.html'
            }
            worker = (ROOT / 'sw.js').read_text(encoding='utf-8')
            worker = worker.replace('/* ASSET_MANIFEST */ {}', json.dumps(manifest))
            self.respond(200, 'text/javascript; charset=utf-8', worker.encode())
            return
        if path not in files:
            self.json(404, {'error': 'not_found'})
            return
        name, kind = files[path]
        self.respond(200, kind, (ROOT / name).read_bytes())

    def do_POST(self):
        if self.path not in ('/api/walk', '/api/drive'):
            self.json(404, {'error': 'not_found'})
            return
        if self.headers.get('Origin') not in (None, f'http://{self.headers.get("Host")}'):
            self.json(403, {'error': 'origin'})
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 1 <= length <= 2048 or self.headers.get_content_type() != 'application/json':
                raise ValueError
            request = json.loads(self.rfile.read(length))
            start, end = request['start'], request['end']
            for lat, lng in (start, end):
                if not (math.isfinite(lat) and math.isfinite(lng) and 37.54 <= lat <= 37.58 and 126.96 <= lng <= 127.01):
                    raise ValueError
        except (TypeError, ValueError, KeyError):
            self.json(400, {'error': 'invalid_coordinates'})
            return
        _, rest = get_keys(self.explicit_env)
        if not rest:
            self.json(503, {'error': 'rest_key_missing'})
            return
        try:
            if self.path == '/api/drive':
                result = kakao_drive(rest, start, end)
            else:
                result = kakao_walk(rest, start, end, request.get('accessible') is True)
        except urllib.error.HTTPError as error:
            self.json(502, {'error': 'kakao_service', 'upstreamStatus': error.code})
            return
        except (OSError, ValueError, KeyError, TypeError):
            self.json(502, {'error': 'route_unavailable'})
            return
        if result:
            self.json(200, result)
        else:
            self.json(404, {'error': 'route_not_found'})


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=9597)
    parser.add_argument('--env-file', type=Path)
    parser.add_argument('--open', action='store_true')
    args = parser.parse_args()
    Handler.explicit_env = args.env_file
    with ThreadingHTTPServer(('127.0.0.1', args.port), Handler) as server:
        url = f'http://127.0.0.1:{server.server_port}/'
        print(url, flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
