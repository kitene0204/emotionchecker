export function generateGoogleAppsScriptCode(): string {
  return `/**
 * [마음 출석부 - Google Apps Script 백엔드 연동 스크립트]
 * 
 * [배포 및 사용 방법]
 * 1. 구글 스프레드시트 새로 생성 (제목 예: "마음 출석부 DB")
 * 2. 상단 메뉴 [확장 프로그램] > [Apps Script] 클릭
 * 3. 기존 코드를 모두 지우고 본 스크립트 전체를 복사하여 붙여넣기
 * 4. 우측 상단 [배포] > [새 배포] 클릭
 * 5. 유형 선택: [웹 앱 (Web App)]
 *    - 설명: 마음 출석부 API
 *    - 다음 사용자로 실행: [나 (내 계정)]
 *    - 액세스 권한: [모든 사용자 (Anyone)] <- 필수!
 * 6. [배포] 버튼 클릭 후 표시되는 "웹 앱 URL"을 복사하여
 *    마음 출석부 관리자 페이지 > [구글 시트 연동]에 붙여넣기!
 */

const SHEET_RESPONSES = "Responses";
const SHEET_ROSTER = "Roster";
const SHEET_EMOTIONS = "Emotion Dictionary";

function doPost(e) {
  try {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000); // 10초 락 대기

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    initSheetsIfNotExist(ss);

    const contents = e.postData.contents;
    const data = JSON.parse(contents);

    const sheet = ss.getSheetByName(SHEET_RESPONSES);
    
    // 데이터 추출 및 매핑
    const timestamp = data.timestamp || new Date().toISOString();
    const dateStr = data.dateString || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
    const timeStr = data.timeString || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "HH:mm:ss");
    const sessionName = data.sessionName || "미지정 세션";
    const participantName = data.participantName || "익명";
    const phase = data.phase === "before" ? "수업 전 (Before)" : "수업 후 (After)";
    const categoryName = data.categoryName || "";
    const emotionWord = data.emotionWord || "";
    const comment = data.comment || "";

    // Sheet 1: Responses에 행 추가
    // [타임스탬프, 날짜, 시간, 수업명, 이름, 구분(전/후), 감정 카테고리, 상세 감정, 주관식 멘트(기대/소감)]
    sheet.appendRow([
      timestamp,
      dateStr,
      timeStr,
      sessionName,
      participantName,
      phase,
      categoryName,
      emotionWord,
      comment
    ]);

    lock.releaseLock();

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "출석 및 감정 기록이 성공적으로 시트에 저장되었습니다.",
      data: { name: participantName, phase: phase, emotion: emotionWord }
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    initSheetsIfNotExist(ss);

    const action = e.parameter.action || "getSummary";

    if (action === "getRoster") {
      const rosterSheet = ss.getSheetByName(SHEET_ROSTER);
      const data = rosterSheet.getDataRange().getValues();
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        roster: data
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // 기본 요약 반환
    const responsesSheet = ss.getSheetByName(SHEET_RESPONSES);
    const lastRow = responsesSheet.getLastRow();
    
    return ContentService.createTextOutput(JSON.stringify({
      status: "online",
      service: "마음 출석부 Google Sheets Backend",
      totalResponses: Math.max(0, lastRow - 1),
      timestamp: new Date().toISOString()
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// 시트 초기화 및 헤더 생성
function initSheetsIfNotExist(ss) {
  // 1. Responses 시트
  let sheet1 = ss.getSheetByName(SHEET_RESPONSES);
  if (!sheet1) {
    sheet1 = ss.insertSheet(SHEET_RESPONSES);
    const headers = [
      "타임스탬프 (Timestamp)",
      "날짜 (Date)",
      "시간 (Time)",
      "수업명 (Session)",
      "이름 (Name)",
      "구분 (Phase)",
      "감정 카테고리 (Category)",
      "상세 감정 단어 (Emotion)",
      "주관식 멘트 (기대 / 소감)"
    ];
    sheet1.appendRow(headers);
    sheet1.getRange(1, 1, 1, headers.length).setBackground("#10B981").setFontColor("#FFFFFF").setFontWeight("bold");
    sheet1.setFrozenRows(1);
  }

  // 2. Roster 시트
  let sheet2 = ss.getSheetByName(SHEET_ROSTER);
  if (!sheet2) {
    sheet2 = ss.insertSheet(SHEET_ROSTER);
    sheet2.appendRow(["수업명", "참여자 명단 (쉼표 또는 줄바꿈 구분)"]);
    sheet2.getRange(1, 1, 1, 2).setBackground("#3B82F6").setFontColor("#FFFFFF").setFontWeight("bold");
    sheet2.setFrozenRows(1);
  }

  // 3. Emotion Dictionary 시트
  let sheet3 = ss.getSheetByName(SHEET_EMOTIONS);
  if (!sheet3) {
    sheet3 = ss.insertSheet(SHEET_EMOTIONS);
    sheet3.appendRow(["카테고리 코드", "카테고리명", "감정 단어"]);
    sheet3.getRange(1, 1, 1, 3).setBackground("#8B5CF6").setFontColor("#FFFFFF").setFontWeight("bold");
    sheet3.setFrozenRows(1);
  }
}
`;
}
