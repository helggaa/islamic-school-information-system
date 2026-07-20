/** AUTO-FIX AND AUTO-REFRESH FUNCTIONS **/

// Main auto-fix function - calls repair and returns updated data
function autoFixAndRefresh(teacherId) {
  try {
    console.log('Starting auto-fix and refresh for teacher ID:', teacherId);
    
    // 1. First repair the data
    const repairResult = JSON.parse(repairTeacherData(teacherId));
    
    if (!repairResult.success) {
      return JSON.stringify({
        success: false,
        error: repairResult.error,
        teacherId: teacherId
      });
    }
    
    // 2. Get the updated data
    const updatedData = getTeacherProfileDataById(teacherId);
    
    if (!updatedData) {
      return JSON.stringify({
        success: false,
        error: "Failed to get updated data after repair",
        teacherId: teacherId
      });
    }
    
    // 3. Format the tanggal lahir
    const formattedData = formatTeacherDataForDisplay(updatedData);
    
    console.log('Auto-fix completed successfully');
    return JSON.stringify({
      success: true,
      message: 'Data berhasil diperbaiki dan direfresh',
      teacherData: formattedData,
      teacherId: teacherId
    });
    
  } catch (error) {
    console.error('Error in autoFixAndRefresh:', error);
    return JSON.stringify({
      success: false,
      error: error.toString(),
      teacherId: teacherId
    });
  }
}

// Format teacher data for display - fix tanggal lahir format
function formatTeacherDataForDisplay(teacherData) {
  try {
    if (!teacherData || !Array.isArray(teacherData)) {
      return teacherData;
    }
    
    // Create a copy to avoid modifying original
    const formattedData = [...teacherData];
    
    // Fix tanggal lahir format (index 7)
    if (formattedData[7]) {
      const dateValue = formattedData[7];
      console.log('Original tanggal lahir value:', dateValue, 'Type:', typeof dateValue);
      
      // Try to parse the date
      let parsedDate;
      
      if (dateValue instanceof Date) {
        parsedDate = dateValue;
      } else if (typeof dateValue === 'string') {
        // Try to parse various date formats
        if (dateValue.match(/^\d{2}-\d{2}-\d{4}$/)) {
          // Already in dd-MM-yyyy format
          parsedDate = parseDDMMYYYY(dateValue);
        } else if (dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
          // yyyy-MM-dd format
          parsedDate = new Date(dateValue);
        } else {
          // Try parsing as regular date string
          parsedDate = new Date(dateValue);
        }
      } else if (typeof dateValue === 'number') {
        // Could be a timestamp
        parsedDate = new Date(dateValue);
      }
      
      // Format to dd-MM-yyyy if we have a valid date
      if (parsedDate && !isNaN(parsedDate.getTime())) {
        const day = String(parsedDate.getDate()).padStart(2, '0');
        const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
        const year = parsedDate.getFullYear();
        formattedData[7] = `${day}-${month}-${year}`;
        console.log('Formatted tanggal lahir to:', formattedData[7]);
      } else {
        // Keep original if can't parse
        formattedData[7] = dateValue.toString();
      }
    }
    
    // Fix masa kerja format (index 12)
    if (formattedData[12]) {
      let masaKerja = formattedData[12];
      if (typeof masaKerja === 'string') {
        // Remove any non-numeric characters except decimal point
        masaKerja = masaKerja.replace(/[^0-9.,]/g, '').replace(',', '.');
      }
      // Convert to number if possible
      const masaKerjaNum = parseFloat(masaKerja);
      if (!isNaN(masaKerjaNum)) {
        formattedData[12] = masaKerjaNum.toString();
      }
    }
    
    return formattedData;
    
  } catch (error) {
    console.error('Error in formatTeacherDataForDisplay:', error);
    return teacherData; // Return original if formatting fails
  }
}

// Helper function to parse dd-MM-yyyy format
function parseDDMMYYYY(dateString) {
  try {
    const parts = dateString.split('-');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1; // Months are 0-indexed
      const year = parseInt(parts[2], 10);
      return new Date(year, month, day);
    }
  } catch (error) {
    console.error('Error parsing date:', error);
  }
  return null;
}

// Format tanggal lahir for saving to spreadsheet (convert to proper date)
function formatTanggalLahirForSave(dateString) {
  try {
    if (!dateString || dateString.trim() === '') {
      return '';
    }
    
    console.log('Formatting for save:', dateString);
    
    // Check if already in dd-MM-yyyy format
    if (dateString.match(/^\d{2}-\d{2}-\d{4}$/)) {
      // Parse dd-MM-yyyy to Date object
      const parts = dateString.split('-');
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      
      const date = new Date(year, month, day);
      if (!isNaN(date.getTime())) {
        console.log('Converted to date:', date);
        return date; // Return as Date object for Google Sheets
      }
    }
    
    // Try parsing as other date formats
    const parsedDate = new Date(dateString);
    if (!isNaN(parsedDate.getTime())) {
      console.log('Parsed as date:', parsedDate);
      return parsedDate;
    }
    
    // Return original if can't parse
    console.log('Returning original string');
    return dateString;
    
  } catch (error) {
    console.error('Error in formatTanggalLahirForSave:', error);
    return dateString;
  }
}

// Auto-save with auto-fix and auto-refresh
function autoSaveEditTeacherProfile(datax) {
  try {
    console.log('autoSaveEditTeacherProfile called with datax:', datax);
    
    // Validate input
    if (!datax || !Array.isArray(datax) || datax.length < 15) {
      return JSON.stringify({
        success: false,
        error: "Invalid data format",
        teacherId: datax && datax[0] ? datax[0].toString() : 'unknown'
      });
    }
    
    const teacherId = datax[0] ? datax[0].toString().trim() : '';
    console.log('Processing teacher ID:', teacherId);
    
    // Format tanggal lahir before saving
    const tanggalLahirIndex = 7; // Index in datax array
    if (datax[tanggalLahirIndex]) {
      const formattedDate = formatTanggalLahirForSave(datax[tanggalLahirIndex]);
      datax[tanggalLahirIndex] = formattedDate;
      console.log('Formatted tanggal lahir for save:', formattedDate);
    }
    
    // First, save the data using existing function
    const saveResult = JSON.parse(saveEditTeacherProfile(datax));
    
    if (!saveResult.success) {
      return JSON.stringify(saveResult);
    }
    
    // Then auto-fix and get updated data
    return autoFixAndRefresh(teacherId);
    
  } catch (error) {
    console.error('Unexpected error in autoSaveEditTeacherProfile:', error);
    return JSON.stringify({
      success: false,
      error: error.toString(),
      teacherId: datax && datax[0] ? datax[0].toString() : 'unknown'
    });
  }
}

/**  Get teacher by email - UPDATED with auto-fix **/
function getTeacherProfileData(email) {
  try {
    console.log('getTeacherProfileData called with:', email);
    
    if (!email || email.toString().trim() === '') {
      console.error('Invalid email');
      return null;
    }
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sheet = ss.getSheetByName('Teacher');
    
    if (!sheet) {
      console.error('Teacher sheet not found');
      return null;
    }
    
    const allData = sheet.getDataRange().getValues();
    console.log('Total rows in sheet:', allData.length);
    
    const searchEmail = email.toString().trim().toLowerCase();
    
    // Skip header row (row 1)
    for (let i = 1; i < allData.length; i++) {
      const row = allData[i];
      if (row[2] && row[2].toString().trim().toLowerCase() === searchEmail) {
        console.log(`Found teacher at row ${i + 1}:`, row[4]);
        // Format the data before returning
        return formatTeacherDataForDisplay(row);
      }
    }
    
    console.log('Teacher not found with email:', email);
    return null;
    
  } catch (error) {
    console.error('Error in getTeacherProfileData:', error);
    return null;
  }
}

/**  Get teacher by ID - UPDATED with auto-fix **/
function getTeacherProfileDataById(teacherId) {
  try {
    console.log('getTeacherProfileDataById called with:', teacherId);
    
    if (!teacherId || teacherId.toString().trim() === '') {
      console.error('Invalid teacher ID');
      return null;
    }
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sheet = ss.getSheetByName('Teacher');
    
    if (!sheet) {
      console.error('Teacher sheet not found');
      return null;
    }
    
    // Get ALL data including header row
    const allData = sheet.getDataRange().getValues();
    console.log('Total rows in sheet:', allData.length);
    
    // Skip header row (row 1)
    for (let i = 1; i < allData.length; i++) {
      const row = allData[i];
      if (row[0] && row[0].toString().trim() === teacherId.toString().trim()) {
        console.log(`Found teacher at row ${i + 1}:`, row[4]);
        // Format the data before returning
        return formatTeacherDataForDisplay(row);
      }
    }
    
    console.log('Teacher not found with ID:', teacherId);
    return null;
    
  } catch (error) {
    console.error('Error in getTeacherProfileDataById:', error);
    return null;
  }
}

/**  Get teacher by any identifier - UPDATED with auto-fix **/
function getTeacherByAnyIdentifier(identifier) {
  try {
    console.log('Looking up teacher by any identifier:', identifier);
    
    if (!identifier || identifier.toString().trim() === '') {
      return null;
    }
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sheet = ss.getSheetByName("Teacher");
    
    if (!sheet) {
      return null;
    }
    
    const allData = sheet.getDataRange().getValues();
    const identifierTrimmed = identifier.toString().trim();
    
    // Skip header row (row 1)
    for (let i = 1; i < allData.length; i++) {
      const row = allData[i];
      
      // Check ID (column A)
      if (row[0] && row[0].toString().trim() === identifierTrimmed) {
        console.log('Found teacher by ID');
        return formatTeacherDataForDisplay(row);
      }
      
      // Check email (column C)
      if (row[2] && row[2].toString().trim().toLowerCase() === identifierTrimmed.toLowerCase()) {
        console.log('Found teacher by email');
        return formatTeacherDataForDisplay(row);
      }
    }
    
    console.log('No teacher found with identifier:', identifier);
    return null;
    
  } catch (error) {
    console.error('Error in getTeacherByAnyIdentifier:', error);
    return null;
  }
}

/**  Edit Data - UPDATED with auto-fix **/
function saveEditTeacherProfile(datax) {
  try {
    console.log('saveEditTeacherProfile called with datax:', datax);
    
    // Validate input
    if (!datax || !Array.isArray(datax) || datax.length < 15) {
      console.error('Invalid data format or length');
      return JSON.stringify({
        success: false,
        error: "Invalid data format",
        teacherId: datax && datax[0] ? datax[0].toString() : 'unknown'
      });
    }
    
    const teacherId = datax[0] ? datax[0].toString().trim() : '';
    console.log('Processing teacher ID:', teacherId);
    
    // Use the SAME method as admin side
    const vars = {
      spreadsheetId: 'YOUR_SPREADSHEET_ID',
      lastCol: 'Q'
    };
    
    console.log('Opening spreadsheet...');
    const ss = SpreadsheetApp.openById(vars.spreadsheetId);
    const sheet = ss.getSheetByName('Teacher');
    
    if (!sheet) {
      console.error('Teacher sheet not found');
      return JSON.stringify({
        success: false,
        error: "Teacher sheet not found",
        teacherId: teacherId
      });
    }
    
    // Get ALL data from the sheet (including headers)
    const allData = sheet.getDataRange().getValues();
    console.log('Total rows in sheet (including headers):', allData.length);
    
    // Find teacher by ID - start from row 2 (index 1) since row 1 is header
    let rowIndex = -1;
    for (let i = 1; i < allData.length; i++) {
      const row = allData[i];
      if (row[0] && row[0].toString().trim() === teacherId) {
        rowIndex = i;
        break;
      }
    }
    
    console.log('Found teacher at row index (0-based):', rowIndex);
    
    if (rowIndex === -1) {
      console.error('Teacher not found with ID:', teacherId);
      return JSON.stringify({
        success: false,
        error: "Teacher not found",
        teacherId: teacherId
      });
    }
    
    // The actual row in the sheet (1-based)
    const actualRow = rowIndex + 1;
    console.log('Actual row in sheet (1-based):', actualRow);
    
    // Get current values
    const currentRow = allData[rowIndex];
    const currentEmail = currentRow[2] ? currentRow[2].toString().trim() : '';
    console.log('Current email from sheet:', currentEmail);
    
    // Clean masa kerja
    let masaKerjaValue = datax[12] || '';
    if (masaKerjaValue && masaKerjaValue.toString().trim() !== '') {
      masaKerjaValue = masaKerjaValue.toString().replace(/[^0-9.,]/g, '').replace(',', '.');
      masaKerjaValue = parseFloat(masaKerjaValue) || '';
    }
    
    // Format tanggal lahir for saving
    let tanggalLahirValue = datax[7] || '';
    if (tanggalLahirValue) {
      tanggalLahirValue = formatTanggalLahirForSave(tanggalLahirValue);
    }
    
    // Prepare updates - ALWAYS use original email from sheet
    const updates = [
      {col: 1, value: teacherId},  // Column A: ID (don't change)
      {col: 2, value: datax[1] || ''},  // Column B: NIP
      {col: 3, value: currentEmail},    // Column C: Email - NEVER change
      {col: 4, value: datax[3] || ''},  // Column D: Password
      {col: 5, value: datax[4] || ''},  // Column E: Nama
      {col: 6, value: datax[5] || ''},  // Column F: Gender
      {col: 7, value: datax[6] || ''},  // Column G: Tempat Lahir
      {col: 8, value: tanggalLahirValue},  // Column H: Tanggal Lahir (formatted)
      {col: 9, value: datax[8] || ''},  // Column I: Mata Pelajaran
      {col: 10, value: datax[9] || ''}, // Column J: Status
      {col: 11, value: datax[10] || ''}, // Column K: Golongan
      {col: 12, value: datax[11] || ''}, // Column L: Pendidikan
      {col: 13, value: masaKerjaValue},  // Column M: Masa Kerja
      {col: 14, value: datax[13] || ''}, // Column N: Jabatan
      {col: 15, value: currentRow[14] || ''}, // Column O: Foto (don't change)
      {col: 16, value: datax[14] || ''}, // Column P: No HP
      {col: 17, value: new Date().toLocaleString('id-ID')} // Column Q: Waktu Update
    ];
    
    console.log('Applying updates to row', actualRow);
    
    // Apply updates
    for (const update of updates) {
      if (update.value !== undefined && update.value !== null && update.value !== '') {
        try {
          sheet.getRange(actualRow, update.col).setValue(update.value);
          console.log(`Column ${update.col} (${String.fromCharCode(64 + update.col)}) set to:`, update.value);
        } catch (e) {
          console.error(`Error updating column ${update.col}:`, e);
        }
      }
    }
    
    // Force save
    SpreadsheetApp.flush();
    console.log('Updates saved successfully');
    
    // Return success response
    const response = {
      success: true,
      message: 'Data berhasil diperbarui',
      teacherId: teacherId,
      updatedEmail: currentEmail,
      emailChanged: false,
      requiresRefresh: true
    };
    
    console.log('Returning response:', response);
    return JSON.stringify(response);
    
  } catch (error) {
    console.error('Unexpected error in saveEditTeacherProfile:', error);
    console.error('Error stack:', error.stack);
    
    return JSON.stringify({
      success: false,
      error: error.toString(),
      teacherId: datax && datax[0] ? datax[0].toString() : 'unknown'
    });
  }
}

/** Repair teacher data - ENHANCED **/
function repairTeacherData(teacherId) {
  try {
    console.log('Repairing teacher data for ID:', teacherId);
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sheet = ss.getSheetByName('Teacher');
    
    if (!sheet) {
      return JSON.stringify({ success: false, error: "Sheet not found" });
    }
    
    const allData = sheet.getDataRange().getValues();
    let rowIndex = -1;
    
    // Find the teacher
    for (let i = 1; i < allData.length; i++) {
      if (allData[i][0] && allData[i][0].toString().trim() === teacherId.toString().trim()) {
        rowIndex = i;
        break;
      }
    }
    
    if (rowIndex === -1) {
      return JSON.stringify({ success: false, error: "Teacher not found" });
    }
    
    const actualRow = rowIndex + 1;
    const teacherData = allData[rowIndex];
    
    // Format the data
    const fixedData = formatTeacherDataForDisplay(teacherData);
    
    // Write back the fixed data
    for (let col = 1; col <= fixedData.length; col++) {
      if (col - 1 < fixedData.length) {
        sheet.getRange(actualRow, col).setValue(fixedData[col-1]);
      }
    }
    
    // Format tanggal lahir column as date
    try {
      const tanggalLahirCell = sheet.getRange(actualRow, 8); // Column H
      tanggalLahirCell.setNumberFormat('dd-MM-yyyy');
    } catch (e) {
      console.log('Could not set date format:', e);
    }
    
    SpreadsheetApp.flush();
    
    console.log('Teacher data repaired for ID:', teacherId);
    return JSON.stringify({ 
      success: true, 
      message: 'Data berhasil diperbaiki',
      teacherId: teacherId
    });
    
  } catch (error) {
    console.error('Error in repairTeacherData:', error);
    return JSON.stringify({ success: false, error: error.toString() });
  }
}

/**  Get classes and subjects that the teacher teaches from jadwalSiswa */
function getTeacherClassesAndSubjects(email) {
  try {
    console.log(`Getting classes for teacher email: ${email}`);
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    
    // Get teacher name from email
    const teacherSheet = ss.getSheetByName("Teacher");
    const teacherData = teacherSheet.getDataRange().getValues();
    const teachers = teacherData.slice(1);
    
    const teacher = teachers.find(row => {
      const teacherEmail = row[2] ? row[2].toString().trim() : '';
      return teacherEmail === email;
    });
    
    if (!teacher) {
      console.error(`Teacher not found for email: ${email}`);
      return [];
    }
    
    const teacherName = teacher[4] ? teacher[4].toString().trim() : '';
    console.log(`Found teacher: ${teacherName}`);
    
    // Get all subjects from listPelajaran
    const listPelajaranSheet = ss.getSheetByName("listPelajaran");
    const pelajaranData = listPelajaranSheet.getDataRange().getValues();
    const allSubjects = pelajaranData.slice(1).map(row => row[0]).filter(subject => subject);
    
    // Get nilaiSiswa sheet headers to see available subjects
    const nilaiSiswaSheet = ss.getSheetByName("nilaiSiswa");
    const nilaiHeaders = nilaiSiswaSheet.getRange(1, 1, 1, nilaiSiswaSheet.getLastColumn()).getValues()[0];
    console.log('Available subjects in nilaiSiswa:', nilaiHeaders.filter(h => h && h.includes('Nilai')).length);
    
    // Get schedule data
    const jadwalSheet = ss.getSheetByName("jadwalSiswa");
    const jadwalData = jadwalSheet.getDataRange().getValues();
    const scheduleData = jadwalData.slice(1);
    
    const teacherClasses = [];
    const seenCombinations = new Set();
    
    // Process each schedule row
    scheduleData.forEach((row, rowIndex) => {
      if (row.length < 5) return;
      
      const kelas = row[1] ? row[1].toString().trim() : '';
      if (!kelas) return;
      
      // Check each time slot
      for (let colIndex = 4; colIndex <= 18; colIndex++) {
        const scheduleTeacher = row[colIndex] ? row[colIndex].toString().trim() : '';
        const scheduleSubject = row[colIndex-1] ? row[colIndex-1].toString().trim() : '';
        
        if (scheduleTeacher && teacherName && 
            scheduleTeacher.toString().trim().toLowerCase() === teacherName.toString().trim().toLowerCase()) {
          
          console.log(`Found teacher ${teacherName} teaching ${scheduleSubject} in ${kelas}`);
          
          let matchedSubject = null;
          
          if (scheduleSubject) {
            const scheduleSubjectLower = scheduleSubject.toLowerCase().trim();
            
            // Find matching column in nilaiSiswa
            for (let i = 0; i < nilaiHeaders.length; i++) {
              if (nilaiHeaders[i] && nilaiHeaders[i].toString().toLowerCase().includes(scheduleSubjectLower)) {
                matchedSubject = nilaiHeaders[i];
                break;
              }
            }
            
            // If not found in headers, try matching with listPelajaran
            if (!matchedSubject) {
              matchedSubject = allSubjects.find(subj => {
                if (!subj) return false;
                const subjLower = subj.toString().toLowerCase().trim();
                return subjLower.includes(scheduleSubjectLower) || scheduleSubjectLower.includes(subjLower);
              });
            }
            
            // If still not found, use schedule subject as is
            if (!matchedSubject) {
              matchedSubject = scheduleSubject;
            }
            
            const combination = `${kelas}|${matchedSubject}`;
            
            if (!seenCombinations.has(combination)) {
              teacherClasses.push([kelas, matchedSubject, teacherName]);
              seenCombinations.add(combination);
              console.log(`Added class: ${kelas} - ${matchedSubject} - ${teacherName}`);
            }
          }
        }
      }
    });
    
    console.log(`Total unique classes found for ${teacherName}: ${teacherClasses.length}`);
    return teacherClasses;
    
  } catch (error) {
    console.error(`Error in getTeacherClassesAndSubjects: ${error}`);
    return [];
  }
}

function getAllSubjects() {
  const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
  const listPelajaranSheet = ss.getSheetByName("listPelajaran");
  const pelajaranData = listPelajaranSheet.getDataRange().getValues().slice(1);
  
  return pelajaranData.map(row => row[0]).filter(subject => subject);
}

// Get available academic years
function getAcademicYears() {
  const currentYear = new Date().getFullYear();
  const years = [];
  
  for (let year = 2021; year <= currentYear + 1; year++) {
    years.push(`${year}/${year + 1}`);
  }
  return years;
}

// Get students from Student sheet and their grades from nilaiSiswa sheet
function getGradesForClassSubject(kelas, subject, semester, tahunAjaran) {
  try {
    console.log(`Getting grades for class: ${kelas}, subject: "${subject}", semester: ${semester}, tahunAjaran: ${tahunAjaran}`);
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    
    // 1. GET STUDENTS FROM STUDENT SHEET
    const studentSheet = ss.getSheetByName("Student");
    const studentData = studentSheet.getDataRange().getValues();
    const students = studentData.slice(1);
    
    console.log(`Total students in sheet: ${students.length}`);
    
    // Filter students by KELAS 
    const classStudents = students.filter(row => {
      if (row.length <= 10) return false;
      const studentClass = row[10] ? row[10].toString().trim() : '';
      return studentClass === kelas;
    });
    
    console.log(`Students in class ${kelas}: ${classStudents.length}`);
    
    if (classStudents.length === 0) {
      console.log(`No students found in class ${kelas}`);
      return [];
    }
    
    // 2. GET EXISTING GRADES FROM NILAISISWA SHEET
    const gradeSheet = ss.getSheetByName("nilaiSiswa");
    const gradeData = gradeSheet.getDataRange().getValues();
    const grades = gradeData.slice(2);
    
    console.log(`Total grade records: ${grades.length}`);
    
    // Get headers to find subject column dynamically
    const headers = gradeData[0];
    let subjectNumCol = -1;
    let subjectLetterCol = -1;
    
    console.log('Searching for subject in headers:', subject);
    
    // Find the subject column in headers
    for (let i = 0; i < headers.length; i++) {
      if (headers[i] && headers[i].toString().trim() === subject) {
        subjectNumCol = i;
        // Letter grade is usually next column
        if (i + 1 < headers.length && headers[i + 1] && headers[i + 1].toString().includes('Huruf')) {
          subjectLetterCol = i + 1;
        }
        break;
      }
    }
    
    // If not found, try case-insensitive search
    if (subjectNumCol === -1) {
      const subjectLower = subject.toLowerCase().trim();
      for (let i = 0; i < headers.length; i++) {
        if (headers[i] && headers[i].toString().toLowerCase().trim() === subjectLower) {
          subjectNumCol = i;
          if (i + 1 < headers.length && headers[i + 1] && headers[i + 1].toString().toLowerCase().includes('huruf')) {
            subjectLetterCol = i + 1;
          }
          break;
        }
      }
    }
    
    // If still not found, try partial match
    if (subjectNumCol === -1) {
      const subjectLower = subject.toLowerCase().trim();
      for (let i = 0; i < headers.length; i++) {
        if (headers[i] && headers[i].toString().toLowerCase().includes(subjectLower)) {
          subjectNumCol = i;
          if (i + 1 < headers.length && headers[i + 1] && headers[i + 1].toString().toLowerCase().includes('huruf')) {
            subjectLetterCol = i + 1;
          }
          break;
        }
      }
    }
    
    if (subjectNumCol === -1) {
      console.error(`Subject "${subject}" not found in nilaiSiswa headers`);
      console.log('Available headers:', headers.filter(h => h).join(', '));
      return [];
    }
    
    console.log(`Subject columns - numeric: ${subjectNumCol}, letter: ${subjectLetterCol}`);
    
    // Find Tahun Ajaran column
    let tahunAjaranCol = -1;
    for (let i = 0; i < headers.length; i++) {
      if (headers[i] && headers[i].toString().toLowerCase().includes('tahun') && headers[i].toString().toLowerCase().includes('ajaran')) {
        tahunAjaranCol = i;
        break;
      }
    }
    
    if (tahunAjaranCol === -1) {
      tahunAjaranCol = 30; // Default if not found
    }
    
    // 3. COMBINE STUDENT DATA WITH GRADES
    const result = classStudents.map(student => {
      const studentID = student[0] ? student[0].toString().trim() : '';
      const studentName = student[4] ? student[4].toString().trim() : '';
      
      // Find existing grades for this student, semester, and tahun ajaran
      let numericGrade = '';
      let letterGrade = '';
      const semesterStr = semester.toString();
      
      for (let i = 0; i < grades.length; i++) {
        const gradeRow = grades[i];
        
        if (gradeRow.length <= subjectNumCol) continue;
        
        const gradeStudentID = gradeRow[0] ? gradeRow[0].toString().trim() : '';
        const gradeSemester = gradeRow[2] ? gradeRow[2].toString() : '';
        const gradeTahunAjaran = gradeRow[tahunAjaranCol] ? gradeRow[tahunAjaranCol].toString().trim() : '';
        const gradeKelas = gradeRow[3] ? gradeRow[3].toString().trim() : '';
        
        if (gradeStudentID === studentID && 
            gradeSemester === semesterStr && 
            gradeTahunAjaran === tahunAjaran &&
            gradeKelas === kelas) {
          
          numericGrade = gradeRow[subjectNumCol] || '';
          if (subjectLetterCol !== -1 && subjectLetterCol < gradeRow.length) {
            letterGrade = gradeRow[subjectLetterCol] || '';
          }
          
          // Convert to string and trim
          if (numericGrade) numericGrade = numericGrade.toString().trim();
          if (letterGrade) letterGrade = letterGrade.toString().trim();
          break;
        }
      }
      
      return {
        studentID: studentID,
        studentName: studentName,
        numericGrade: numericGrade,
        letterGrade: letterGrade,
        semester: semester,
        kelas: kelas,
        tahunAjaran: tahunAjaran,
        subject: subject
      };
    });
    
    console.log(`Processed ${result.length} students for grading`);
    return result;
    
  } catch (error) {
    console.error(`Error in getGradesForClassSubject: ${error}`);
    return [];
  }
}

// Update multiple grades at once
function updateMultipleGrades(gradeUpdates, teacherEmail, semester, tahunAjaran) {
  try {
    console.log(`Updating grades for semester ${semester}, tahun ajaran ${tahunAjaran}`);
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const gradeSheet = ss.getSheetByName("nilaiSiswa");
    
    // Get all data
    const allData = gradeSheet.getDataRange().getValues();
    const existingGrades = allData.slice(2);
    const headers = allData[0];
    
    let updateCount = 0;
    let newRows = [];
    
    gradeUpdates.forEach(update => {
      // Find subject column dynamically
      let subjectNumCol = -1;
      let subjectLetterCol = -1;
      const subjectLower = update.subject.toLowerCase().trim();
      
      for (let i = 0; i < headers.length; i++) {
        if (headers[i] && headers[i].toString().toLowerCase().trim() === update.subject.toLowerCase().trim()) {
          subjectNumCol = i;
          if (i + 1 < headers.length && headers[i + 1] && headers[i + 1].toString().toLowerCase().includes('huruf')) {
            subjectLetterCol = i + 1;
          }
          break;
        }
      }
      
      // If not found, try partial match
      if (subjectNumCol === -1) {
        for (let i = 0; i < headers.length; i++) {
          if (headers[i] && headers[i].toString().toLowerCase().includes(subjectLower)) {
            subjectNumCol = i;
            if (i + 1 < headers.length && headers[i + 1] && headers[i + 1].toString().toLowerCase().includes('huruf')) {
              subjectLetterCol = i + 1;
            }
            break;
          }
        }
      }
      
      if (subjectNumCol === -1) {
        console.error(`Subject "${update.subject}" not found in headers for update`);
        return;
      }
      
      // Find Tahun Ajaran column
      let tahunAjaranCol = -1;
      for (let i = 0; i < headers.length; i++) {
        if (headers[i] && headers[i].toString().toLowerCase().includes('tahun') && headers[i].toString().toLowerCase().includes('ajaran')) {
          tahunAjaranCol = i;
          break;
        }
      }
      
      if (tahunAjaranCol === -1) {
        tahunAjaranCol = 30;
      }
      
      // Find if student already has a record
      let existingRowIndex = -1;
      
      for (let i = 0; i < existingGrades.length; i++) {
        const gradeRow = existingGrades[i];
        
        if (gradeRow.length <= subjectNumCol) continue;
        
        const gradeStudentID = gradeRow[0] ? gradeRow[0].toString().trim() : '';
        const gradeSemester = gradeRow[2] ? gradeRow[2].toString() : '';
        const gradeTahunAjaran = gradeRow[tahunAjaranCol] ? gradeRow[tahunAjaranCol].toString().trim() : '';
        const gradeKelas = gradeRow[3] ? gradeRow[3].toString().trim() : '';
        
        if (gradeStudentID === update.studentID && 
            gradeSemester === update.semester.toString() && 
            gradeTahunAjaran === tahunAjaran &&
            gradeKelas === update.kelas) {
          existingRowIndex = i;
          break;
        }
      }
      
      if (existingRowIndex !== -1) {
        // Update existing record
        const actualRow = existingRowIndex + 3;
        
        if (update.numericGrade !== undefined && update.numericGrade !== null && update.numericGrade !== '') {
          gradeSheet.getRange(actualRow, subjectNumCol + 1).setValue(update.numericGrade);
        }
        
        if (subjectLetterCol !== -1 && update.letterGrade !== undefined && update.letterGrade !== null && update.letterGrade !== '') {
          gradeSheet.getRange(actualRow, subjectLetterCol + 1).setValue(update.letterGrade);
        }
        
        updateCount++;
      } else {
        // Create new record
        const studentSheet = ss.getSheetByName("Student");
        const allStudentData = studentSheet.getDataRange().getValues();
        const students = allStudentData.slice(1);
        
        const student = students.find(row => {
          const studentID = row[0] ? row[0].toString().trim() : '';
          return studentID === update.studentID;
        });
        
        if (student) {
          // Check if we already created a new row for this student
          const existingNewRowIndex = newRows.findIndex(newRow => {
            const newRowStudentID = newRow[0] ? newRow[0].toString().trim() : '';
            const newRowSemester = newRow[2] ? newRow[2].toString() : '';
            const newRowTahunAjaran = newRow[tahunAjaranCol] ? newRow[tahunAjaranCol].toString().trim() : '';
            const newRowKelas = newRow[3] ? newRow[3].toString().trim() : '';
            
            return newRowStudentID === update.studentID && 
                   newRowSemester === update.semester.toString() && 
                   newRowTahunAjaran === tahunAjaran &&
                   newRowKelas === update.kelas;
          });
          
          if (existingNewRowIndex !== -1) {
            // Update existing new row
            newRows[existingNewRowIndex][subjectNumCol] = update.numericGrade || '';
            if (subjectLetterCol !== -1) {
              newRows[existingNewRowIndex][subjectLetterCol] = update.letterGrade || '';
            }
          } else {
            // Create new row
            const totalColumns = headers.length;
            const newRow = new Array(totalColumns).fill('');
            
            // Set basic info
            newRow[0] = student[0]; // ID
            newRow[1] = student[4]; // Nama
            newRow[2] = semester; // Semester
            newRow[3] = update.kelas; // Kelas
            
            // Set the subject grades
            newRow[subjectNumCol] = update.numericGrade || '';
            if (subjectLetterCol !== -1) {
              newRow[subjectLetterCol] = update.letterGrade || '';
            }
            
            // Set tahun ajaran
            newRow[tahunAjaranCol] = tahunAjaran;
            
            newRows.push(newRow);
          }
          updateCount++;
        }
      }
    });
    
    // Add new rows if any
    if (newRows.length > 0) {
      let nextRow = 3;
      while (gradeSheet.getRange(nextRow, 1).getValue() !== '') {
        nextRow++;
      }
      
      console.log(`Adding ${newRows.length} new rows at row ${nextRow}`);
      
      const numCols = newRows[0].length;
      gradeSheet.getRange(nextRow, 1, newRows.length, numCols).setValues(newRows);
    }
    
    console.log(`Successfully updated ${updateCount} grades`);
    return `${updateCount} nilai berhasil diperbarui untuk Tahun Ajaran ${tahunAjaran}`;
    
  } catch (error) {
    console.error(`Error in updateMultipleGrades: ${error}`);
    return `Error: ${error.toString()}`;
  }
}

function getTeacherNameByEmail(email) {
  const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
  const teacherSheet = ss.getSheetByName("Teacher");
  const teacherData = teacherSheet.getDataRange().getValues().slice(1);
  const teacher = teacherData.find(row => row[2] === email);
  return teacher ? teacher[4] : '';
}

// Get dokumen by teacher ID - ENHANCED with security
function getDokumenByTeacherId(teacherId) {
  try {
    // Validate input
    if (!teacherId || teacherId.toString().trim() === '') {
      console.error('Invalid teacher ID provided');
      return [];
    }
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sheet = ss.getSheetByName("Dokumen");
    
    if (!sheet) {
      console.error('Dokumen sheet not found');
      return [];
    }
    
    // Get all data starting from row 3 (after headers)
    const data = sheet.getDataRange().getValues();
    
    // Row 0 is header, row 1 is sub-header, data starts at row 2 (index 2)
    const filteredData = [];
    
    // Start from row 2 (index 2) to skip headers
    for (let i = 2; i < data.length; i++) {
      const row = data[i];
      // Column index 4 is teacher ID (E column)
      if (row[4] && row[4].toString().trim() === teacherId.toString().trim()) {
        filteredData.push(row);
      }
    }
    
    console.log(`Found ${filteredData.length} documents for teacher ID: ${teacherId}`);
    return filteredData;
    
  } catch (error) {
    console.error('Error in getDokumenByTeacherId:', error);
    return [];
  }
}

// Process dokumen form for teacher - ENHANCED with security check
function processDokumenForm(formObject, teacherEmail) {
  try {
    // Verify that the teacher is uploading for themselves
    if (!formObject.idGuru || !teacherEmail) {
      return { 
        success: false, 
        error: 'Missing teacher information' 
      };
    }
    
    // Get teacher data to verify ownership
    const teacherData = getTeacherProfileData(teacherEmail);
    if (!teacherData) {
      return { 
        success: false, 
        error: 'Teacher not found' 
      };
    }
    
    // Verify that the teacher ID in the form matches the logged-in teacher
    if (formObject.idGuru.toString().trim() !== teacherData[0].toString().trim()) {
      return { 
        success: false, 
        error: 'Unauthorized: You can only upload documents for your own account' 
      };
    }
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sheet = ss.getSheetByName("Dokumen");
    
    // Generate ID
    const id = generateIDDokumen();
    
    // Handle file upload
    let fileUrl = '';
    if (formObject.myFile1 && formObject.myFile1.bytes) {
      const folder = DriveApp.getFolderById('YOUR_DOCUMENT_FOLDER_ID');
      const blob = Utilities.newBlob(formObject.myFile1.bytes, formObject.myFile1.mimeType, formObject.myFile1.name);
      const file = folder.createFile(blob);
      fileUrl = file.getUrl();
    }
    
    // Prepare data row
    const row = [
      id,
      formObject.nama,
      formObject.jenisDok,
      fileUrl,
      formObject.idGuru,
      formObject.namaGuru,
      formObject.keterangan,
      new Date().toLocaleString('id-ID')
    ];
    
    sheet.appendRow(row);
    
    return { 
      success: true, 
      message: 'Dokumen berhasil diupload',
      dokumenId: id 
    };
  } catch (error) {
    console.error('Error in processDokumenForm:', error);
    return { 
      success: false, 
      error: error.toString() 
    };
  }
}

// Generate ID for Dokumen
function generateIDDokumen() {
  const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
  const sheet = ss.getSheetByName("Dokumen");
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 2) {
    return 'D-0001';
  }
  
  const lastId = sheet.getRange(lastRow, 1).getValue();
  
  if (!lastId || !lastId.startsWith('D-')) {
    return 'D-0001';
  }
  
  const lastNum = parseInt(lastId.split('-')[1]);
  const newNum = lastNum + 1;
  return 'D-' + newNum.toString().padStart(4, '0');
}

// Delete dokumen by ID
function deleteDokumenData(dokumenId) {
  try {
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sheet = ss.getSheetByName("Dokumen");
    const data = sheet.getDataRange().getValues();
    
    let rowIndex = -1;
    for (let i = 2; i < data.length; i++) {
      if (data[i][0] === dokumenId) {
        rowIndex = i + 1;
        break;
      }
    }
    
    if (rowIndex !== -1) {
      sheet.deleteRow(rowIndex);
      return { success: true, message: 'Dokumen berhasil dihapus' };
    } else {
      return { success: false, error: 'Dokumen tidak ditemukan' };
    }
  } catch (error) {
    console.error('Error in deleteDokumenData:', error);
    return { success: false, error: error.toString() };
  }
}

/**  Edit Foto - ADDED BACK **/
function saveEditIMG(e) {
  try {
    console.log('saveEditIMG called with e:', e);
    
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sheet = ss.getSheetByName("Teacher");
    const data = sheet.getDataRange().getDisplayValues();
    const row = data.findIndex(r => r[0] == e.idSTD2) + 1;
    
    console.log('Found teacher at row:', row);
    
    let imglh = "";
    if (e.myFileIMG && e.myFileIMG.bytes && e.myFileIMG.bytes.length > 0) {
      const folder = DriveApp.getFolderById("YOUR_TEACHER_PHOTO_FOLDER_ID");
      const blob = Utilities.newBlob(e.myFileIMG.bytes, e.myFileIMG.mimeType, e.myFileIMG.name);
      const file = folder.createFile(blob);
      imglh = "https://drive.google.com/uc?export=view&id=" + file.getId();
      console.log('Photo uploaded to:', imglh);
    }
    
    if (row > 0 && imglh) {
      sheet.getRange(row, 15).setValue(imglh);
      // Force save
      SpreadsheetApp.flush();
      console.log('Photo saved to row', row, 'column 15');
      
      return { 
        success: true, 
        message: 'Foto berhasil diupload', 
        photoUrl: imglh 
      };
    }
    
    console.error('Failed to upload photo: row =', row, 'imglh =', imglh);
    return { 
      success: false, 
      error: 'Gagal upload foto. Pastikan file gambar valid.' 
    };
    
  } catch (error) {
    console.error('Error in saveEditIMG:', error);
    return { 
      success: false, 
      error: 'Terjadi kesalahan: ' + error.toString() 
    };
  }
}