# 강의 슬라이드와 스틱맨 삽화

**[체험판 HTML 받기](https://github.com/samahn0601/claude-artifact/raw/main/downloads/studio-v2.html)** · [일곱 장 강의 예시 보기](examples/meeting.pdf) · [편집용 PPTX 받기](https://github.com/samahn0601/claude-artifact/raw/main/examples/meeting.pptx)

홍순성 · HONGS LAB의 [Claude 아티팩트 갤러리](https://methylo.github.io/claude-artifact/)에서 출발한 개인 포크입니다. 두 디자인 시스템을 참고해 각각 독립적으로 실행할 수 있는 스킬을 새로 작성했습니다. v2는 이 포크의 버전입니다.

| [테라코타 강의 슬라이드](skills/terracotta-slides/SKILL.md) | [스틱맨 개념 삽화](skills/stickman-svg/SKILL.md) |
|---|---|
| ![강의 표지와 제목 편집 화면](examples/studio.png) | ![회의 메모를 네 계단으로 표현한 그림과 이름표 편집 화면](examples/ink.png) |
| 15개 레이아웃과 3가지 색상. HTML, 편집 가능한 PPTX, PDF를 만듭니다. | 14개 구도와 12가지 자세. SVG 원본과 PNG, 그림 설명을 만듭니다. |
| [슬라이드 스킬 ZIP](https://github.com/samahn0601/claude-artifact/raw/main/downloads/terracotta-slides-v2.zip) · [원고 형식](skills/terracotta-slides/references/layouts.md) | [삽화 스킬 ZIP](https://github.com/samahn0601/claude-artifact/raw/main/downloads/stickman-svg-v2.zip) · [구도 선택표](skills/stickman-svg/references/composition.md) |

## 먼저 한 장 만들어 보기

체험판 파일을 저장하고 브라우저에서 여세요. **스틱맨 삽화 → 계단**에서 이름표를 바꾸고 **발표에 넣기**를 누르면 여섯 장짜리 회의록 강의의 마무리 앞에 그림이 들어갑니다. **발표 HTML 저장**을 누르면 발표 파일 안에 그림도 저장됩니다. 방향키로 이동하고 N으로 발표자 메모, F로 전체 화면을 켭니다. 발표자 메모는 파일에 포함되므로 배포 전에 검토하세요.

체험판은 예제 문구와 구도 편집용입니다. 입력을 서버로 보내지 않으며 브라우저를 닫으면 편집 상태가 사라집니다. 발표에 넣는 삽화는 한 장으로, 다시 넣으면 교체됩니다. 여러 장의 그림, 전체 레이아웃과 PPTX·PDF 출력은 스킬에서 지원합니다.

## 스킬 설치

1. 위 ZIP 중 사용할 스킬을 받으세요. 두 파일은 각각 한 개의 스킬 폴더와 `SKILL.md`를 담고 있습니다. [체크섬](downloads/SHA256SUMS-v2.txt)과 스크립트도 확인할 수 있습니다.
2. Claude에서는 [플러그인](https://claude.ai/plugins)의 **Add → Upload plugin**에서 ZIP을 한 개씩 올립니다. 기존 화면은 **Customize → Skills → + → Create skill → Upload a skill**로 들어갑니다. 실행 환경에서 코드 실행을 허용해야 합니다. [Claude 공식 안내](https://support.claude.com/en/articles/12512180-use-skills-in-claude)
3. 로컬에서 사용할 때는 원하는 프로젝트의 스킬 경로에 압축을 풉니다. [Claude Code](https://code.claude.com/docs/en/skills)는 `.claude/skills/`, Codex는 `.agents/skills/` 아래에 `terracotta-slides/SKILL.md` 또는 `stickman-svg/SKILL.md`가 오도록 둡니다. 같은 이름의 기존 폴더가 있으면 변경 내용을 먼저 비교하세요.

### 요청 예시

> 테라코타 강의 슬라이드로 신입 팀장에게 회의록을 쓰는 법을 가르쳐 줘. 여섯 장 안에 나쁜 예와 고친 예, 실습 한 번을 넣고 발표자 노트가 있는 PPTX로 만들어 줘.

> 스틱맨 삽화로 초안, 검토, 수정, 낭독이 반복되는 과정을 그려 줘. 블로그 본문용 SVG와 대체 설명이 필요해.

> 스틱맨 계단으로 메모에 할 일, 담당자, 기한을 더하는 과정을 그리고, 그 그림을 강의 중간에 넣어 줘. 그림 설명은 본문에서 크게 보여 줘.

## 직접 실행

기본 HTML과 SVG는 Node.js 18 이상만 있으면 됩니다. 글꼴 파일을 포함하지 않으며 원격 글꼴을 요청하지 않습니다. 운영체제에 한글 글꼴이 필요합니다.

```sh
node skills/terracotta-slides/scripts/render.cjs skills/terracotta-slides/assets/example.json lecture.html
node skills/stickman-svg/scripts/render.cjs skills/stickman-svg/assets/example.json diagram.svg
```

선택 출력에는 아래 패키지를 사용합니다. 이미 설치된 환경에서는 해당 패키지를 재사용하세요. 브라우저는 Playwright의 Chromium 또는 설치된 Chrome을 사용합니다.

```sh
npm install --no-save pptxgenjs@4 jszip@3 playwright
npx playwright install chromium
node tools/sample.cjs
```

`tools/sample.cjs`는 두 스킬을 연결하여 `.artifacts/`에 일곱 장 발표를 HTML·PPTX·PDF로 만듭니다. PPTX의 글자·표·차트는 편집할 수 있고 삽화는 PNG입니다. 삽화 자체를 바꾸려면 SVG나 입력 JSON을 수정하세요. 수치 검사는 일부 출처 누락·단위 오류를 찾습니다. 원문과 수치의 일치 여부는 따로 확인해야 합니다.

## 검증과 재빌드

```sh
node --test tests/core.test.cjs
python3 tools/build.py
node tests/browser.cjs
```

- [핵심 검사](tests/core.test.cjs)는 입력 경계, 대비, 0과 결측, 가상 자료 표시, 한글 줄바꿈, 구도별 항목 수를 확인합니다.
- [통합 검사](tests/browser.cjs)는 배포 ZIP을 빈 폴더에서 실행하고, 15개 레이아웃과 삽화 14종 × 4개 출력 모드의 예시를 확인합니다. 또한 체험판에서 수정한 SVG·PNG·HTML을 오프라인으로 저장해 다시 읽습니다. [독립 사용 시나리오](tests/scenarios.md)는 에이전트 평가용입니다.
- [빌드 스크립트](tools/build.py)는 스킬 폴더에서 ZIP을, 같은 렌더러와 `studio/`에서 체험판을 만듭니다. 체크섬은 해당 빌드 산출물 기준입니다.
- 설계는 [Agent Skills 명세](https://agentskills.io/specification)와 [Anthropic의 스킬 작성 지침](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)을 참고했습니다. [W3C의 텍스트 대비](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)와 [복잡한 그림 설명](https://www.w3.org/WAI/tutorials/images/complex/)을 검사와 작성 기준에 반영했습니다.

## 원본과 범위

[원본 저장소](https://github.com/methylo/claude-artifact/tree/22d464311d75fc46705846ec344345081d2ee347) · [v1 소개](README-v1.md) · [원본 28개 견본과 v2의 대응](examples/mapping.md) · [변경 기록](CHANGELOG.md)

원본의 `design-systems/`와 v1 ZIP은 유지했습니다. 포크의 v2 ZIP에는 별도로 작성한 스킬과 실행 코드, 새 예시만 담았습니다. 기반 커밋에는 별도 LICENSE 파일이 없으며 원본에 새 라이선스를 부여하지 않았습니다.
