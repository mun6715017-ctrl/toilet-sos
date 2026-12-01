# 토일렛 에스오에스 · 카카오맵판

Windows에서 `start-kakao.cmd`를 실행하면 브라우저에서 `http://127.0.0.1:9597/`이 열립니다. Python 3.11 이상과 인터넷 연결이 필요합니다.

1. 카카오디벨로퍼스에서 카카오맵 API를 활성화하고, JavaScript 키의 SDK 도메인에 `http://127.0.0.1:9597`을 등록합니다.
2. `.env.example`을 같은 폴더의 `.env`로 복사한 뒤 발급받은 키를 입력합니다.

```dotenv
KAKAO_JAVASCRIPT_KEY=발급받은_JavaScript_키
KAKAO_REST_API_KEY=발급받은_REST_API_키
```

다른 위치에 설정 파일이 있다면 `python server.py --env-file "설정 파일의 전체 경로" --open`으로 실행할 수 있습니다. 로컬 실행 시 기존 `Downloads\myeongdong (1)\.env`나 첨부 원본의 REST 설정도 읽습니다. JavaScript 키는 카카오 지도 SDK 로딩에 사용하며, REST 키는 Python 서버 내부에서만 사용합니다.

앱은 명동역 반경 1.5km의 시설 데이터 118건를 사용합니다. 화장실 유형을 선택하면 카카오 지도 핀과 목록에 같은 시설이 표시됩니다. 도보 길찾기는 카카오맵 REST API로 요청합니다. 경로선, 진행 방향 화살표, 예상 거리·시간과 한국어로 제공된 경로 단계가 앱에 표시됩니다. 운영시간과 실제 출입 조건은 시설 상세에서 확인하세요.

시설 목록은 [서울시 공중화장실 위치정보](https://data.seoul.go.kr/dataList/OA-22586/S/1/datasetView.do)와 [서울 중구청 개방화장실 자료](https://junggu.seoul.kr/popup/open.jsp?cid=1456162056&custom1=10483&mode=view&page=&sf_category1=)를 바탕으로 구성했습니다. 상세 화면에 시설별 출처를 표시합니다.

이 실행기는 PC에서 확인하는 용도입니다. 공개 QR 운영에는 HTTPS와 도메인 등록, 서버 측 인증 및 호출량 관리가 필요합니다.

[카카오 지도 Web API 등록 안내](https://apis.map.kakao.com/web/guide/) · [카카오맵 도보 경로 API](https://developers.kakao.com/docs/ko/kakaomap/rest-api#get-walking-routes)
