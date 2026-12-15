# 구도 선택표

```json
{
  "title":"초안을 다시 읽는 순서",
  "layout":"cycle",
  "labels":["초안","검토","수정"],
  "icons":["note","search","pen"],
  "caption":"고친 문장을 처음부터 다시 읽는다",
  "size":"blog"
}
```

필수 값은 `title`, `layout`, `labels`, `caption`이다. `size`는 블로그 `blog`(기본 1600×900), 인쇄용 `wide`(1920×1080), 정사각형 `square`(1080×1080) 중 고른다. 슬라이드 본문에 넣을 때는 `slide`(1920×1080)를 선택한다. 이 모드는 캡션을 대체 설명에만 남기므로 캡션의 요지를 슬라이드의 본문이나 결론에 적는다. SVG는 벡터라 크기를 바꿀 수 있다. 선택 항목 `note`는 상단의 짧은 주석이고 `description`은 화면을 읽는 사람에게 관계를 더 설명하는 문장이다.

| 관계 | layout | labels 순서와 개수 |
|---|---|---|
| 순차 진행 | flow | 3~5개, 왼쪽부터 |
| 중심과 가지 | hub | 3~5개, 중심은 별도 center에 입력 |
| 두 대안 | compare | 2개, 오른쪽 강조 |
| 두 기준 | matrix | 행 우선 4개, axes에 왼쪽 열·오른쪽 열·위 행·아래 행 순서로 이름 4개 |
| 일의 인계 | relay | 역할 2~4개, actors로 실제 인물이나 도우미 지정 |
| 누적 | stairs | 아래층부터 3~4개 |
| 반복 | cycle | 위에서 시계방향 3~5개, 시작 항목을 끝에 중복하지 않음 |
| 선별 | funnel | 넓은 범주부터 최종 결과까지 3~4개 |
| 교집합 | venn | 왼쪽 집합, 공통점, 오른쪽 집합 순으로 3개 |
| 시점 | timeline | 시간순 3~5개 |
| 균형 | balance | 2개. 둘이 같은 높이에 놓이므로 우열을 나타내는 경우에는 compare 사용 |
| 한 사람의 변화 | change | 전후 2개 |
| 점검 | checklist | 3~5개, focus를 주면 해당 항목에 체크 표시 |
| 책상 장면 | scene | 왼쪽·오른쪽 소품 2개와 선택한 선반 소품 1개 |

- 이름표는 보통 한글 2~6자로 쓴다. 최대 길이는 일반 7자, 교집합 5자, 점검표 15자 정도다. 캡션은 한 문장으로 쓰고 긴 설명은 본문으로 옮긴다.
- `icons`는 flow, hub, compare, stairs, cycle, timeline, scene, matrix, balance에 쓴다. `note check clock person talk search book folder idea pen flag box` 중 이름표마다 하나를 고른다. 생략하면 단어와 순서로 추정하므로 의미가 중요한 소품은 직접 지정한다.
- `actors`는 relay, change, compare에 쓴다. `stand point think walk read review write sit cheer receive shelve ai` 중 역할마다 하나씩 고른다. 책을 건네받거나 서가에 꽂을 때는 receive와 shelve를 쓴다. 예를 들어 두 사람이 원고를 주고받으면 `["write","review"]`다.
- `focus`는 강조할 항목의 1부터 시작하는 순번이다. venn, balance, funnel은 관계 자체가 고정되어 있어 생략한다. 정보 전달을 색이나 강조에만 의존하지 않는다.

## 삽입

SVG에는 제목과 관계 설명, 흰 배경이 들어 있다. 글꼴을 다운로드하지 않는다. Gaegu, Nanum Pen Script와 운영체제의 한글 글꼴을 차례로 사용한다. 그림에 스크립트나 전역 CSS, 공유 ID가 없어 같은 페이지에 여러 장을 넣을 수 있다.

HTML 본문에서는 그림을 독립된 div나 figure에 넣고 너비를 확인한다. 복잡한 그림은 생성 명령이 출력한 설명을 사람이 검토한 뒤 인접한 본문이나 펼쳐 읽는 설명에도 제공한다. img 태그로 연결할 경우 alt를 별도로 쓴다. 블로그가 인라인 SVG를 제거한다면 PNG와 대체 설명을 사용한다. 벡터 원본과 입력 JSON은 후속 수정용으로 보관한다.
