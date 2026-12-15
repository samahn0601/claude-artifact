---
name: stickman-svg
description: 한국어 책·블로그·강의의 개념, 절차, 역할과 관계를 흑백 스틱맨 선화와 편집 가능한 SVG 도식으로 만든다. 스틱맨 삽화, 블로그 인라인 SVG, 손글씨 느낌의 단계·비교·순환 그림을 요청할 때 사용한다. 사진 보정, 로고, 수치 그래프 작업은 제외한다.
metadata:
  version: "2.0.0"
---

# 스틱맨 개념 삽화

1. 독자가 그림을 보고 설명할 판단을 한 문장으로 정리한다. 문장의 관계에 맞춰 [구도 선택표](references/composition.md)에서 한 구도를 고른다. 시간 순서, 부분과 전체, 원인과 결과를 구분한다. 비교를 인과로 바꾸거나 반복이 없는 일에 순환 화살표를 넣지 않는다.
2. 역할과 동작을 짧은 이름표로 옮긴다. 핵심 정보가 많으면 자연스러운 경계에서 그림을 나누고 원고 순서를 유지한다. 한 장에 이름표가 많다고 임의로 단계를 버리지 않는다. 인물의 손에 든 소품과 자세로 역할을 드러낸다. AI가 실제로 맡는 일에만 원형 도우미를 쓴다.
3. [입력 예시](assets/example.json)를 참고해 작업 폴더에 JSON을 작성한다. `title`은 짧은 대체 이름, `caption`은 보이는 결론이다. 슬라이드에 삽입할 때는 `size: "slide"`로 작은 캡션을 숨기고 그 요지를 발표 본문에 크게 쓴다. 화살표 순서만으로 전달할 수 없는 시각적 의미는 `description`에 보충한다.
4. 아래 명령을 스킬 폴더 기준으로 실행한다. Node.js 18 이상으로 SVG를 만들 수 있다. PNG에는 Playwright와 Chromium 또는 Chrome이 필요하다.

```sh
node scripts/render.cjs /path/to/scene.json --check
node scripts/render.cjs /path/to/scene.json /path/to/scene.svg
node scripts/render.cjs /path/to/scene.json /path/to/scene.png
```

5. SVG 원본을 열어 눈·손·소품, 단계 수, 화살표 방향, 글자와 선의 간격을 확인한다. 블로그용은 본문 폭과 모바일 폭에서도 확인한다. 글꼴이 없는 환경에서는 대체 글꼴로 보일 수 있다. 잘리면 이름표를 다듬거나 구도를 바꾸고 다시 렌더링한다.
6. 요청한 파일과 짧은 대체 설명을 준다. 블로그에 삽입할 때는 [삽입 안내](references/composition.md#삽입)를 따른다. 스크립트를 실행할 수 없을 때는 같은 원칙을 지켜 독립 SVG 코드를 제공하고 렌더링을 확인하지 못했음을 밝힌다.
