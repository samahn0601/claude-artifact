# claude-artifact

Claude 아티팩트로 만든 디자인 작업물(디자인 시스템·슬라이드 디자인·책 삽화)을 모아 주기적으로 발행하는 갤러리 저장소다. 아티팩트 도구 코드는 담지 않는다. 스킬은 [claude-skill-book](https://github.com/methylo/claude-skill-book)에, 디자인 작업물은 이곳에 둔다.

갤러리 페이지: https://methylo.github.io/claude-artifact/

## 카테고리

| 폴더 | 담는 것 |
| --- | --- |
| `design-systems/` | 색·글꼴·간격 토큰과 컴포넌트 규칙을 담은 디자인 시스템 |
| `slide-designs/` | Slides 아티팩트로 만든 덱의 표지·본문 장면 |
| `book-illustrations/` | 책 원고용 삽화 |

## 작업물 폴더 구성

작업물 하나가 폴더 하나다. 모든 폴더에 `meta.yml`과 `previews/`(또는 이미지)를 둔다.

```
design-systems/hongs-slide-b/
  meta.yml          제목·카테고리·발행일·버전·요약·태그·미리보기 목록
  previews/*.png    갤러리 카드와 README에 쓰는 화면 캡처
  README.md 등      아티팩트에서 직접 만든 원본 파일
```

작업물마다 `downloads/<이름>-v<버전>.zip` 내려받기 파일과 `INSTALL.md` 설치 안내를 둔다.

갤러리 목록은 루트의 `works.json`이 정한다. 새 작업물을 올리면 `works.json`에 한 항목, `CHANGELOG.md`에 한 줄을 더한다.

## 발행 작업물

| 작업물 | 카테고리 | 발행 | 받기 |
| --- | --- | --- | --- |
| [삽화 스틱맨 디자인 시스템](design-systems/hongs-illust-stickman/) | 디자인 시스템 | 2026-12-14 v1 | [ZIP](downloads/hongs-illust-stickman-v1.zip) · [설치 방법](design-systems/hongs-illust-stickman/INSTALL.md) · [블로그에 넣기](design-systems/hongs-illust-stickman/BLOG-INLINE.md) |
| [HONGS 슬라이드 B형](design-systems/hongs-slide-b/) | 디자인 시스템 | 2026-12-13 v1 | [ZIP](downloads/hongs-slide-b-v1.zip) · [설치 방법](design-systems/hongs-slide-b/INSTALL.md) |

![HONGS 슬라이드 B형 본문 슬라이드](design-systems/hongs-slide-b/previews/ContentSlide.png)

## 올리지 않는 것

- Claude 아티팩트 화면을 그리는 실행 파일(`artifact-type/` 아래 app.js 등). 아티팩트 서비스의 파일이라 옮기지 않는다.
- 글꼴 파일. 디자인 시스템이 쓰는 글꼴은 각 배포처에서 받는다.
- 수강생 정보, 출간 전 원고 문장처럼 공개 범위가 정해지지 않은 내용.

발행 절차는 [PUBLISHING.md](PUBLISHING.md)에 있다.
