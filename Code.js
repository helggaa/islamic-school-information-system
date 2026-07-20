// let MySheets = SpreadsheetApp.getActiveSpreadsheet();
// let LoginSheet  = MySheets.getSheetByName("Student");   
const urlWA = 'https://jogja.wablas.com/api/v2/send-message';
const tokenWA = 'yourToken.YourKey'; 

function doGet(e) {
  let page = e.parameter.page;
  if (page == null) page = "index";
  var output = HtmlService.createTemplateFromFile(page);
  return output.evaluate()
    .addMetaTag('viewport', 'width=device-width , initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**  INCLUDE HTML PARTS, EG. JAVASCRIPT, CSS, OTHER HTML FILES */
function include(filename) {
  return HtmlService.createTemplateFromFile(filename)
    .evaluate()
    .getContent();
}

function myURL() {
  return ScriptApp.getService().getUrl();
}

function getPageUrl(page) {
  return ScriptApp.getService().getUrl() + "?page=" + page;
}

function getSessionInfo() {
  var session = {
    loggedIn: false,
    role: '',
    email: ''
  };
  
  // Check if user is logged in (you'll need to implement proper session storage)
  var userProperties = PropertiesService.getUserProperties();
  var userEmail = userProperties.getProperty('userEmail');
  var userRole = userProperties.getProperty('userRole');
  
  if (userEmail && userRole) {
    session.loggedIn = true;
    session.role = userRole;
    session.email = userEmail;
  }
  
  return session;
}

function logoutUser() {
  try {
    var userProperties = PropertiesService.getUserProperties();
    userProperties.deleteProperty('userEmail');
    userProperties.deleteProperty('userRole');
    
    // Also clear script cache
    CacheService.getScriptCache().remove('user_session');
    
    return true;
  } catch (error) {
    console.error('Logout error:', error);
    return false;
  }
}

function checkLogin(email, password) {
  // Hard-coded admin credentials
  var validAdminEmail = 'Sorry I Hardcoded it'; //change or dont use hardcode
  var validAdminPassword = 'Sorry I Hardcoded it'; //change or dont use hardcode
  
  // Check if it's admin
  if (email.toLowerCase() === validAdminEmail.toLowerCase() && 
      password === validAdminPassword) {
    
    // Store session info
    var userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty('userEmail', email);
    userProperties.setProperty('userRole', 'admin');
    
    return 'ADMIN';
  }
  
  // Check if it's a teacher
  var teacherData = getAllTeacherData();
  for (var i = 0; i < teacherData.length; i++) {
    if (teacherData[i][2] === email && teacherData[i][3] === password) {
      
      // Store session info
      var userProperties = PropertiesService.getUserProperties();
      userProperties.setProperty('userEmail', email);
      userProperties.setProperty('userRole', 'teacher');
      
      return 'TEACHER';
    }
  }

  // Check if it's a student
  var studentData = getAllData();
  for (var j = 0; j < studentData.length; j++) {
    if (studentData[j][2] === email && studentData[j][3] === password) { // Email col C, Password col D
      
      var userProperties = PropertiesService.getUserProperties();
      userProperties.setProperty('userEmail', email);
      userProperties.setProperty('userRole', 'student');
      
      return 'STUDENT';
    }
  }
  
  return 'FALSE';
}

function getTeacherProfileData(email) {
  const teacher = getTeacherByEmail(email);
  if (teacher) {
    return teacher;
  }
  return null;
}

function getTeacherByEmail(email) {
  const sheet = SpreadsheetApp.openById(globalTeacherVariables().spreadsheetId).getSheetByName("Teacher");
  const data = sheet.getRange("A3:Q" + sheet.getLastRow()).getValues();
  
  // Email is in column C (index 2)
  for (var i = 0; i < data.length; i++) {
    if (data[i][2] === email) {
      return data[i];
    }
  }
  return null;
}

/** LOGIN WRAPPER FOR loginStudent.html */
function loginUser(email, password) {
  var role = checkLogin(email, password);

  if (role === 'STUDENT') {
    return "success";
  }
  return "failed";
}

///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


/** 
################################################## STUDENT ###############################################################
*/
function globalVariables() {
  var varArray = {
    spreadsheetId: 'yourSheetID',
    dataRange: 'Student!A3:S',
    idRange: 'Student!A2:S',
    lastCol: 'S',
    insertRange: 'Student!A1:S1',
    sheetID: '0'
  };
  return varArray;
  
}

/**  PROCESS FORM */
function processForm(formObject) {
  const vars = globalVariables();
  let isNew = false;

  if (formObject.RecId && checkID(formObject.RecId)) {
    updateData(getFormValues(formObject), vars.spreadsheetId, getRangeByID(formObject.RecId));
  } else {
    appendData(getFormValues(formObject), vars.spreadsheetId, vars.insertRange);
    isNew = true;
  }

  if (isNew) {
    try {
      let noHp = formObject.noHp.toString().replace(/\D/g, '');
      if (noHp.startsWith("0")) {
        noHp = "62" + noHp.slice(1);
      } else if (!noHp.startsWith("62")) {
        noHp = "62" + noHp;
      }

      const pesanWA = "*Kependudukan KOS RT.03*\n\n" +
        "Hai *" + formObject.nama + "* \uD83D\uDC4B\n\n" +
        "Anda telah terdaftar sebagai penghuni kos di, dan menjadi warga Kos di Wilayah RT.03 Padukuhan Seturan dengan ID_Dengan anda terdata di Database RT.03, anda *WAJIB* mematuhi dan mengikuti aturan yang ada di wilayah RT.03 RW.01 Padukuhan Seturan dan siap diberi sanksi apabila melanggar aturan,dan Norma yang berlaku di wilayah ini_.\n\n" +
        "Jika anda membutuhkan surat,silahkan menuju ke Permohonan Surat di website dan mengisi Form menggunakan ID Warga yang sudah kami berikan. Pilih permohonan sesuai dengan Kebutuhan anda, jika sudah silahkan mendatangi Pak RT, untuk meminta tanda tangan dan cap basah.\n\n" +
        "*_Hormati dan hargai aturan yang ada di wilayah RT.03 RW.01 Padukuhan Seturan_*\n" +
        "*Terima kasih*\n";

      const payload = JSON.stringify({
        data: [
          {
            phone: noHp,
            message: pesanWA
          }
        ]
      });

      const headers = {
        Authorization: tokenWA,
        'Content-Type': 'application/json'
      };

      const options = {
        method: 'POST',
        headers: headers,
        payload: payload,
        muteHttpExceptions: true
      };

      const response = UrlFetchApp.fetch(urlWA, options);
      Logger.log("Wablas Response: " + response.getContentText());
    } catch (error) {
      Logger.log("Gagal kirim WA: " + error);
    }
  }

  return getAllData();
}

function generateID() {
  const sheet = SpreadsheetApp.openById(globalVariables().spreadsheetId).getSheetByName("Student");
  const idData = sheet.getRange("A3:A" + sheet.getLastRow()).getValues(); // Ambil semua ID dari kolom A mulai baris ke-3
  const existingIDs = idData.flat().filter(id => id && typeof id === 'string'); // Buang null/empty

  const prefix = "S-0000";
  let maxNumber = 0;

  existingIDs.forEach(id => {
    const number = parseInt(id.replace("S-", ""), 10);
    if (!isNaN(number) && number > maxNumber) {
      maxNumber = number;
    }
  });

  return `S-${maxNumber + 1}`;
}

var folder1 = DriveApp.getFolderById('YourDriveFolderID');

/**  GET FORM VALUES AS AN ARRAY */
function getFormValues(formObject) {
if (formObject.RecId && checkID(formObject.RecId)) {

    if ((formObject.myFile1.length > 0)) {
      var blob1 = formObject.myFile1;
      var file1 = folder1.createFile(blob1);
      file1 = file1.getUrl();

    } else if ((formObject.myFile1.length > 0)) {
      var blob1 = formObject.myFile1;
      var file1 = folder1.createFile(blob1);
      file1 = file1.getUrl();
    }

    var values = [
      [formObject.RecId.toString(),
      formObject.nisn,
      formObject.email,
      formObject.password,
      formObject.nama,
      formObject.tempatlahir,
      formObject.tglLahir,
      formObject.alamatAsal,
      formObject.gender,
      formObject.agama,
      formObject.kelas,
      formObject.fatherName,
      formObject.pekerjaanAyah,
      formObject.namaIbu,
      formObject.pekerjaanIbu,
      formObject.noHp,
      formObject.regYear,

      file1,
      new Date().toLocaleString()
      ]
    ];
  } else {

    if ((formObject.myFile1.length > 0)) {
      var blob1 = formObject.myFile1;
      var file1 = folder1.createFile(blob1);
      file1 = file1.getUrl();
    } else if ((formObject.myFile1.length > 0)) {
      var blob1 = formObject.myFile1;
      var file1 = folder1.createFile(blob1);
      file1 = file1.getUrl();
    }

    /** Reference https://webapps.stackexchange.com/a/51012/244121 */
    var values = [
      [generateID(),
      formObject.nisn,
      formObject.email,
      formObject.password,
      formObject.nama,
      formObject.tempatlahir,
      formObject.tglLahir,
      formObject.alamatAsal,
      formObject.gender,
      formObject.agama,
      formObject.kelas,
      formObject.fatherName,
      formObject.pekerjaanAyah,
      formObject.namaIbu,
      formObject.pekerjaanIbu,
      formObject.noHp,
      formObject.regYear,

      file1,
      new Date().toLocaleString()
      ]
    ];
  }
  return values;
}

/** 
## CURD FUNCTIONS ----------------------------------------------------------------------------------------
*/


/**  CREATE/ APPEND DATA */
function appendData(values, spreadsheetId, range) {
  var valueRange = Sheets.newRowData();
  valueRange.values = values;
  var appendRequest = Sheets.newAppendCellsRequest();
  appendRequest.sheetID = spreadsheetId;
  appendRequest.rows = valueRange;
  var results = Sheets.Spreadsheets.Values.append(valueRange, spreadsheetId, range, {
    valueInputOption: "RAW"
  });
}


/**  READ DATA */
function readData(spreadsheetId, range) {
  var result = Sheets.Spreadsheets.Values.get(spreadsheetId, range);
  return result.values;
}


/**  UPDATE DATA */
function updateData(values, spreadsheetId, range) {
  var valueRange = Sheets.newValueRange();
  valueRange.values = values;
  var result = Sheets.Spreadsheets.Values.update(valueRange, spreadsheetId, range, {
    valueInputOption: "RAW"
  });
}


/** DELETE DATA */
function deleteData(ID) {
  var startIndex = getRowIndexByID(ID);

  var deleteRange = {
    "sheetId": globalVariables().sheetID,
    "dimension": "ROWS",
    "startIndex": startIndex,
    "endIndex": startIndex + 1
  }

  var deleteRequest = [{
    "deleteDimension": {
      "range": deleteRange
    }
  }];
  Sheets.Spreadsheets.batchUpdate({
    "requests": deleteRequest
  }, globalVariables().spreadsheetId);

  return getAllData();
}

/** 
## HELPER FUNCTIONS FOR CRUD OPERATIONS --------------------------------------------------------------
*/


/**  CHECK FOR EXISTING ID, RETURN BOOLEAN */
function checkID(ID) {
  var idList = readData(globalVariables()
    .spreadsheetId, globalVariables().idRange,)
    .reduce(function (a, b) {
      return a.concat(b);
    });
  return idList.includes(ID);
}


/**  GET DATA RANGE A1 NOTATION FOR GIVEN ID */
function getRangeByID(id) {
  if (id) {
    var idList = readData(globalVariables().spreadsheetId, globalVariables().idRange);
    for (var i = 0; i < idList.length; i++) {
      if (id == idList[i][0]) {
        return 'Student!A' + (i + 2) + ':' + globalVariables().lastCol + (i + 2);
      }
    }
  }
}


/**  GET RECORD BY ID */
function getRecordById(id) {
  if (id && checkID(id)) {
    var result = readData(globalVariables().spreadsheetId, getRangeByID(id));
    return result;
  }
}

/**  GET ROW NUMBER FOR GIVEN ID */
function getRowIndexByID(id) {
  if (id) {
    var idList = readData(globalVariables().spreadsheetId, globalVariables().idRange);
    for (var i = 0; i < idList.length; i++) {
      if (id == idList[i][0]) {
        var rowIndex = parseInt(i + 1);
        return rowIndex;
      }
    }
  }
}

function extractNameFromValue(selectId) {
  const val = document.getElementById(selectId).value;
  return val.includes("|") ? val.split("|")[1] : val;
}

/*GET DROPDOWN LIST Kelas */
function getDropdownListKelas(range) {
  var list = readData(globalVariables().spreadsheetId, range);
  return list;
}

/**  GET ALL RECORDS */
function getAllData() {
  var data = readData(globalVariables().spreadsheetId, globalVariables().dataRange);
  return data;
}


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/** 
################################################## Teacher ###############################################################
*/

function globalTeacherVariables() {
  var varArray = {
    spreadsheetId: 'yourSheetID',
    dataRange: 'Teacher!A3:Q',
    idRange: 'Teacher!A2:Q',
    lastCol: 'Q',
    insertRange: 'Teacher!A1:Q1',
    sheetID: '62252715'
  };
  return varArray;
  
}

/**  PROCESS FORM */
function processTeacherForm(formObject) {
  const vars = globalTeacherVariables();
  let isNew = false;

  if (formObject.RecId && checkTeacherID(formObject.RecId)) {
    updateTeacherData(getTeacherFormValues(formObject), vars.spreadsheetId, getRangeTeacherByID(formObject.RecId));
  } else {
    appendTeacherData(getTeacherFormValues(formObject), vars.spreadsheetId, vars.insertRange);
    isNew = true;
  }

  // if (isNew) {
  //   try {
  //     let noHp = formObject.noHp.toString().replace(/\D/g, '');
  //     if (noHp.startsWith("0")) {
  //       noHp = "62" + noHp.slice(1);
  //     } else if (!noHp.startsWith("62")) {
  //       noHp = "62" + noHp;
  //     }

  //     const pesanWA = "*Kependudukan KOS RT.03*\n\n" +
  //       "Hai *" + formObject.nama + "* \uD83D\uDC4B\n\n" +
  //       "Anda telah terdaftar sebagai penghuni kos di *" + formObject.namaKos + "*, dan menjadi warga Kos di Wilayah RT.03 Padukuhan Seturan dengan ID *"+ generateIDAnakKos() +"* \n" +
  //       "_Dengan anda terdata di Database RT.03, anda *WAJIB* mematuhi dan mengikuti aturan yang ada di wilayah RT.03 RW.01 Padukuhan Seturan dan siap diberi sanksi apabila melanggar aturan,dan Norma yang berlaku di wilayah ini_.\n\n" +
  //       "Jika anda membutuhkan surat,silahkan menuju ke Permohonan Surat di website dan mengisi Form menggunakan ID Warga yang sudah kami berikan. Pilih permohonan sesuai dengan Kebutuhan anda, jika sudah silahkan mendatangi Pak RT, untuk meminta tanda tangan dan cap basah.\n\n" +
  //       "*_Hormati dan hargai aturan yang ada di wilayah RT.03 RW.01 Padukuhan Seturan_*\n" +
  //       "*Terima kasih*\n"+
  //       "*KETUA RT.03*\n\n"+
  //       "_*Arif Eko Pratono*_";

  //     const payload = JSON.stringify({
  //       data: [
  //         {
  //           phone: noHp,
  //           message: pesanWA
  //         }
  //       ]
  //     });

  //     const headers = {
  //       Authorization: tokenWA,
  //       'Content-Type': 'application/json'
  //     };

  //     const options = {
  //       method: 'POST',
  //       headers: headers,
  //       payload: payload,
  //       muteHttpExceptions: true
  //     };

  //     const response = UrlFetchApp.fetch(urlWA, options);
  //     Logger.log("Wablas Response: " + response.getContentText());
  //   } catch (error) {
  //     Logger.log("Gagal kirim WA: " + error);
  //   }
  // }

  return getAllTeacherData();
}

function generateIDTeacher() {
  const sheet = SpreadsheetApp.openById(globalTeacherVariables().spreadsheetId).getSheetByName("Teacher");
  const idData = sheet.getRange("A3:A" + sheet.getLastRow()).getValues(); // Ambil semua ID dari kolom A mulai baris ke-3
  const existingIDs = idData.flat().filter(id => id && typeof id === 'string'); // Buang null/empty

  const prefix = "T-0000";
  let maxNumber = 0;

  existingIDs.forEach(id => {
    const number = parseInt(id.replace("T-", ""), 10);
    if (!isNaN(number) && number > maxNumber) {
      maxNumber = number;
    }
  });

  return `T-${maxNumber + 1}`;
}

var folder2 = DriveApp.getFolderById('YOUR_TEACHER_FOLDER_ID');

/**  GET FORM VALUES AS AN ARRAY */
function getTeacherFormValues(formObject) {

  /**  ADD OR REMOVE VARIABLES ACCORDING TO YOUR FORM */
  if (formObject.RecId && checkID(formObject.RecId)) {
    if ((formObject.myFile1.length > 0)) {
      var blob1 = formObject.myFile1;
      var file1 = folder2.createFile(blob1);
      file1 = file1.getUrl();
    } else if ((formObject.myFile1.length > 0)) {
      var blob1 = formObject.myFile1;
      var file1 = folder2.createFile(blob1);
      file1 = file1.getUrl();
    }

    var values = [
      [formObject.RecId.toString(),
      formObject.nip,
      formObject.email,
      formObject.password,
      formObject.nama,
      formObject.gender,
      formObject.tempatLahir,
      formObject.tanggalLahir,
      formObject.mataPelajaran,
      formObject.status, 
      formObject.golongan,
      formObject.pendidikan,
      formObject.masaKerja,
      formObject.jabatan,
      file1,
      formObject.noHp,
      new Date().toLocaleString()
      ]
    ];
  } else {

    if ((formObject.myFile1.length > 0)) {
      var blob1 = formObject.myFile1;
      var file1 = folder2.createFile(blob1);
      file1 = file1.getUrl();
    } else if ((formObject.myFile1.length > 0)) {
      var blob1 = formObject.myFile1;
      var file1 = folder2.createFile(blob1);
      file1 = file1.getUrl();
    }

    /** Reference https://webapps.stackexchange.com/a/51012/244121 */
    var values = [
      [generateIDTeacher(),
      formObject.nip,
      formObject.email,
      formObject.password,
      formObject.nama,
      formObject.gender,
      formObject.tempatLahir,
      formObject.tanggalLahir,
      formObject.mataPelajaran,
      formObject.status, 
      formObject.golongan,
      formObject.pendidikan,
      formObject.masaKerja,
      Array.isArray(formObject.jabatan) ? formObject.jabatan.join(', ') : formObject.jabatan,
      file1,
      formObject.noHp,
      new Date().toLocaleString()
      ]
    ];
  }
  return values;
}

/** 
## CURD FUNCTIONS ----------------------------------------------------------------------------------------
*/


/**  CREATE/ APPEND DATA */
function appendTeacherData(values, spreadsheetId, range) {
  var valueRange = Sheets.newRowData();
  valueRange.values = values;
  var appendRequest = Sheets.newAppendCellsRequest();
  appendRequest.sheetID = spreadsheetId;
  appendRequest.rows = valueRange;
  var results = Sheets.Spreadsheets.Values.append(valueRange, spreadsheetId, range, {
    valueInputOption: "RAW"
  });
}


/**  READ DATA */
function readTeacherData(spreadsheetId, range) {
  var result = Sheets.Spreadsheets.Values.get(spreadsheetId, range);
  return result.values;
}


/**  UPDATE DATA */
function updateTeacherData(values, spreadsheetId, range) {
  var valueRange = Sheets.newValueRange();
  valueRange.values = values;
  var result = Sheets.Spreadsheets.Values.update(valueRange, spreadsheetId, range, {
    valueInputOption: "RAW"
  });
}


/** DELETE DATA */
function deleteTeacherData(ID) {
  var startIndex = getRowIndexTeacherByID(ID);

  var deleteRange = {
    "sheetId": globalTeacherVariables().sheetID,
    "dimension": "ROWS",
    "startIndex": startIndex,
    "endIndex": startIndex + 1
  }

  var deleteRequest = [{
    "deleteDimension": {
      "range": deleteRange
    }
  }];
  Sheets.Spreadsheets.batchUpdate({
    "requests": deleteRequest
  }, globalTeacherVariables().spreadsheetId);

  return getAllTeacherData();
}

/** 
## HELPER FUNCTIONS FOR CRUD OPERATIONS --------------------------------------------------------------
*/


/**  CHECK FOR EXISTING ID, RETURN BOOLEAN */
function checkTeacherID(ID) {
  var idList = readTeacherData(globalTeacherVariables()
    .spreadsheetId, globalTeacherVariables().idRange,)
    .reduce(function (a, b) {
      return a.concat(b);
    });
  return idList.includes(ID);
}


/**  GET DATA RANGE A1 NOTATION FOR GIVEN ID */
function getRangeTeacherByID(id) {
  if (id) {
    var idList = readTeacherData(globalTeacherVariables().spreadsheetId, globalTeacherVariables().idRange);
    for (var i = 0; i < idList.length; i++) {
      if (id == idList[i][0]) {
        return 'Teacher!A' + (i + 2) + ':' + globalTeacherVariables().lastCol + (i + 2);
      }
    }
  }
}


/**  GET RECORD BY ID */
function getRecordTeacherById(id) {
  if (id && checkTeacherID(id)) {
    var result = readTeacherData(globalTeacherVariables().spreadsheetId, getRangeTeacherByID(id));
    return result;
  }
}


/**  GET ROW NUMBER FOR GIVEN ID */
function getRowIndexTeacherByID(id) {
  if (id) {
    var idList = readTeacherData(globalTeacherVariables().spreadsheetId, globalTeacherVariables().idRange);
    for (var i = 0; i < idList.length; i++) {
      if (id == idList[i][0]) {
        var rowIndex = parseInt(i + 1);
        return rowIndex;
      }
    }
  }
}

function extractNameFromValue(selectId) {
  const val = document.getElementById(selectId).value;
  return val.includes("|") ? val.split("|")[1] : val;
}

/**  GET ALL RECORDS */
function getAllTeacherData() {
  var data = readTeacherData(globalTeacherVariables().spreadsheetId, globalTeacherVariables().dataRange);
  return data;
}

// Get teacher data by email for profile page
function getTeacherByEmail(email) {
  const sheet = SpreadsheetApp.openById(globalTeacherVariables().spreadsheetId).getSheetByName("Teacher");
  const data = sheet.getRange("A3:Q" + sheet.getLastRow()).getValues();
  const teacher = data.find(row => row[2] === email); // Email is in column C (index 2)
  return teacher;
}
