/** Get all data from Student sheet */
function getAllData() {
  const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
  const sh = ss.getSheetByName("Student");
  return sh.getDataRange().getDisplayValues();
}

/** Get student profile data by email */
function getStudentProfileData(email) {
  const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
  const sh = ss.getSheetByName("Student");
  const data = sh.getDataRange().getDisplayValues();
  
  // Find student by email (column C/index 2)
  for (let i = 0; i < data.length; i++) {
    if (data[i][2] === email) {
      return data[i];
    }
  }
  return null;
}

/** Update student profile data */
function updateStudentProfile(updatedData, studentEmail) {
  try {
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sh = ss.getSheetByName("Student");
    const data = sh.getDataRange().getValues();
    
    // Find student row by email (column C/index 2)
    for (let i = 0; i < data.length; i++) {
      if (data[i][2] === studentEmail) {
        const row = i + 1; // Convert to 1-based index
        
        // Update only editable fields
        
        if (updatedData.password !== undefined && updatedData.password !== '') {
          sh.getRange(row, 4).setValue(updatedData.password); // D - PASSWORD
        }
        if (updatedData.nama !== undefined) sh.getRange(row, 5).setValue(updatedData.nama); // E - NAMA
        if (updatedData.tempatlahir !== undefined) sh.getRange(row, 6).setValue(updatedData.tempatlahir); //TEMPAT LAHIR
        if (updatedData.tglLahir !== undefined) sh.getRange(row, 7).setValue(updatedData.tglLahir); //TANGGAL LAHIR
        if (updatedData.alamatAsal !== undefined) sh.getRange(row, 8).setValue(updatedData.alamatAsal); //ALAMAT
        if (updatedData.gender !== undefined) sh.getRange(row, 9).setValue(updatedData.gender); //GENDER
        if (updatedData.agama !== undefined) sh.getRange(row, 10).setValue(updatedData.agama); //AGAMA
        if (updatedData.noHp !== undefined) sh.getRange(row, 16).setValue(updatedData.noHp); // NO HP
        if (updatedData.fatherName !== undefined) sh.getRange(row, 12).setValue(updatedData.fatherName); //FATHER NAME
        
        // Update photo if provided
        if (updatedData.photo !== undefined && updatedData.photo !== '') {
          sh.getRange(row, 18).setValue(updatedData.photo); //PHOTO
        }
        
        // Update timestamp (column S/index 18)
        sh.getRange(row, 19).setValue(new Date().toLocaleString());
        
        return { success: true, message: 'Profile updated successfully' };
      }
    }
    throw new Error('Student not found');
  } catch (error) {
    console.error('Update profile error:', error);
    throw new Error('Failed to update profile: ' + error.toString());
  }
}

/** Verify current password before updating */
function verifyCurrentPassword(studentEmail, currentPassword) {
  try {
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sh = ss.getSheetByName("Student");
    const data = sh.getDataRange().getValues();
    
    for (let i = 0; i < data.length; i++) {
      if (data[i][2] === studentEmail) {
        const storedPassword = data[i][3]; // Password
        return storedPassword === currentPassword;
      }
    }
    return false;
  } catch (error) {
    console.error('Verify password error:', error);
    throw new Error('Failed to verify password: ' + error.toString());
  }
}

/** Get dropdown data for forms */
function getDropdownData() {
  // Return default values
  return {
    agama: [
      ['ISLAM'], 
      ['KRISTEN'], 
      ['KATHOLIK'], 
      ['HINDU'], 
      ['BUDHA'], 
      ['KONGHUCU']
    ],
    gender: [
      ['Laki-laki'], 
      ['Perempuan']
    ]
  };
}

/** Get data for student (grades, schedule, teachers) */
function studentGetData(sheetName) {
  try {
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sh = ss.getSheetByName(sheetName);
    
    if (!sh) {
      return [];
    }
    
    const data = sh.getDataRange().getDisplayValues();
    return data.length > 1 ? data.slice(1) : [];
  } catch (error) {
    console.error('Error getting data from ' + sheetName + ': ' + error.toString());
    return [];
  }
}

/** Send email to teacher */
function sendEmailToTeacher(teacherEmail, subject, message, studentName) {
  try {
    const emailBody = `
Message from student: ${studentName}

Subject: ${subject}

Message:
${message}

Please respond to this student through the school system.
    `;
    
    MailApp.sendEmail({
      to: teacherEmail,
      subject: `Student Message: ${subject}`,
      body: emailBody
    });
    
    return true;
  } catch (error) {
    throw new Error('Failed to send email: ' + error.toString());
  }
}

/** Get student schedule based on class */
function getStudentSchedule(studentEmail) {
  try {
    // First get student data to find their class
    const studentData = getStudentProfileData(studentEmail);
    if (!studentData) {
      throw new Error('Student not found');
    }
    
    const studentClass = studentData[10]; // Column K (index 10)
    if (!studentClass) {
      throw new Error('Student class not found');
    }
    
    // Get schedule data
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const scheduleSheet = ss.getSheetByName("jadwalSiswa");
    
    if (!scheduleSheet) {
      throw new Error('Schedule sheet not found');
    }
    
    const scheduleData = scheduleSheet.getDataRange().getDisplayValues();
    if (scheduleData.length <= 1) {
      return [];
    }
    
    const headers = scheduleData[0];
    const studentSchedule = [];
    
    // Filter schedule by student's class (case-insensitive)
    for (let i = 1; i < scheduleData.length; i++) {
      const row = scheduleData[i];
      const rowClass = row[1] ? row[1].trim().toLowerCase() : '';
      const studentClassLower = studentClass.trim().toLowerCase();
      
      if (rowClass === studentClassLower) {
        const scheduleItem = {};
        for (let j = 0; j < headers.length; j++) {
          scheduleItem[headers[j]] = row[j];
        }
        studentSchedule.push(scheduleItem);
      }
    }
    
    return studentSchedule;
  } catch (error) {
    console.error('Error getting student schedule:', error);
    throw new Error('Failed to get schedule: ' + error.toString());
  }
}

/** Get student grades from nilaiSiswa sheet */
function getStudentGrades(studentId, academicYear, semester) {
  try {
    const ss = SpreadsheetApp.openById('YOUR_SPREADSHEET_ID');
    const sheet = ss.getSheetByName('nilaiSiswa');
    
    if (!sheet) {
      return { error: 'Grades sheet not found' };
    }
    
    const data = sheet.getDataRange().getDisplayValues();
    
    // Find student by ID (column A) and filter by academic year and semester if available
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] == studentId) {
        const studentData = data[i];
        const headers = data[0];
        
        // Check if this row matches the requested academic year and semester
        const rowAcademicYear = studentData[30] || '2025/2026'; 
        const rowSemester = studentData[2] || '1';
        
        // If academic year and semester are provided, check if they match
        if (academicYear && rowAcademicYear !== academicYear) continue;
        if (semester && rowSemester !== semester) continue;
        
        // Extract all grades
        const grades = {};
        
        // Map all subjects from headers (adjust starting index based on your sheet)
        for (let j = 4; j < headers.length; j += 2) {
          const subject = headers[j];
          // Skip "Tahun Ajaran" subject
          if (subject && subject.trim() !== '' && subject.trim() !== 'Tahun Ajaran') {
            const numericGrade = studentData[j] || 'n/a';
            const letterGrade = studentData[j+1] || 'n/a';
            
            grades[subject] = {
              numeric: numericGrade === '' ? 'n/a' : numericGrade,
              letter: letterGrade === '' ? 'n/a' : letterGrade
            };
          }
        }
        
        return {
          studentName: studentData[1] || 'Unknown',
          className: studentData[3] || 'Unknown',
          academicYear: rowAcademicYear,
          semester: rowSemester,
          grades: grades
        };
      }
    }
    
    return { error: `Student grades not found${academicYear ? ' for ' + academicYear : ''}${semester ? ' Semester ' + semester : ''}` };
    
  } catch (error) {
    console.error('Error getting student grades:', error);
    return { error: 'Failed to load grades: ' + error.toString() };
  }
}

/** Get latest student grades (for dashboard stats) */
function getLatestStudentGrades(studentId) {
  try {
    const ss = SpreadsheetApp.openById('YOUR_SPREADSHEET_ID');
    const sheet = ss.getSheetByName('nilaiSiswa');
    
    if (!sheet) {
      return { error: 'Grades sheet not found' };
    }
    
    const data = sheet.getDataRange().getDisplayValues();
    let latestRow = null;
    let latestAcademicYear = '';
    let latestSemester = '';
    
    // Find all rows for the student and get the latest one
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] == studentId) {
        const rowAcademicYear = data[i][30] || '2025/2026';
        const rowSemester = data[i][2] || '1';
        
        // Determine if this row is newer than current latest
        if (!latestRow || 
            rowAcademicYear > latestAcademicYear ||
            (rowAcademicYear === latestAcademicYear && rowSemester > latestSemester)) {
          latestRow = data[i];
          latestAcademicYear = rowAcademicYear;
          latestSemester = rowSemester;
        }
      }
    }
    
    if (!latestRow) {
      return { error: 'Student grades not found' };
    }
    
    const studentData = latestRow;
    const headers = data[0];
    
    // Extract all grades
    const grades = {};
    
    for (let j = 4; j < headers.length; j += 2) {
      const subject = headers[j];
      if (subject && subject.trim() !== '' && subject.trim() !== 'Tahun Ajaran') {
        const numericGrade = studentData[j] || 'n/a';
        const letterGrade = studentData[j+1] || 'n/a';
        
        grades[subject] = {
          numeric: numericGrade === '' ? 'n/a' : numericGrade,
          letter: letterGrade === '' ? 'n/a' : letterGrade
        };
      }
    }
    
    return {
      studentName: studentData[1] || 'Unknown',
      className: studentData[3] || 'Unknown',
      academicYear: latestAcademicYear,
      semester: latestSemester,
      grades: grades
    };
  } catch (error) {
    console.error('Error getting latest student grades:', error);
    return { error: 'Failed to load grades: ' + error.toString() };
  }
}

/** Upload photo to Google Drive */
function uploadStudentPhoto(base64Data, fileName, studentEmail) {
  try {
    // Decode base64 data
    const imageData = Utilities.base64Decode(base64Data.split(',')[1]);
    const blob = Utilities.newBlob(imageData, 'image/jpeg', fileName);
    
    // Get the Google Drive folder
    const folderId = 'YOUR_STUDENT_PHOTO_FOLDER_ID';
    const folder = DriveApp.getFolderById(folderId);
    
    // Remove old photo if exists
    const oldFiles = folder.getFilesByName(`${studentEmail}_profile.jpg`);
    while (oldFiles.hasNext()) {
      const oldFile = oldFiles.next();
      oldFile.setTrashed(true);
    }
    
    // Upload new photo
    const file = folder.createFile(blob);
    file.setName(`${studentEmail}_profile.jpg`);
    
    // Set file permissions to viewable by anyone with link
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // Return the file ID for URL construction
    return file.getId();
  } catch (error) {
    console.error('Upload photo error:', error);
    throw new Error('Failed to upload photo: ' + error.toString());
  }
}

/** Update student photo URL in database */
function updateStudentPhoto(studentEmail, fileId) {
  try {
    const ss = SpreadsheetApp.openById("YOUR_SPREADSHEET_ID");
    const sh = ss.getSheetByName("Student");
    const data = sh.getDataRange().getValues();
    
    // Find student row by email (column C/index 2)
    for (let i = 0; i < data.length; i++) {
      if (data[i][2] === studentEmail) {
        const row = i + 1;
        
        const photoUrl = `https://drive.google.com/file/d/${fileId}/view`;
        
        // Update photo URL 
        sh.getRange(row, 18).setValue(photoUrl);
        
        // Update timestamp
        sh.getRange(row, 19).setValue(new Date().toLocaleString());
        
        return { success: true, photoUrl: photoUrl };
      }
    }
    throw new Error('Student not found');
  } catch (error) {
    console.error('Update photo error:', error);
    throw new Error('Failed to update photo: ' + error.toString());
  }
}

/** Update profile with photo (combined function) */
function updateProfileWithPhoto(updatedData, studentEmail, photoBase64, fileName) {
  try {
    let photoFileId = null;
    
    // Upload photo if provided
    if (photoBase64 && photoBase64 !== '') {
      photoFileId = uploadStudentPhoto(photoBase64, fileName, studentEmail);
      updatedData.photo = `https://drive.google.com/file/d/${photoFileId}/view`;
    }
    
    // Update profile data
    const result = updateStudentProfile(updatedData, studentEmail);
    
    if (photoFileId) {
      return { 
        success: true, 
        message: 'Profile and photo updated successfully',
        photoUrl: updatedData.photo
      };
    } else {
      return result;
    }
  } catch (error) {
    console.error('Update profile with photo error:', error);
    throw new Error('Failed to update profile: ' + error.toString());
  }
}

/** Get photo thumbnail URL */
function getPhotoThumbnailUrl(photoUrl) {
  if (!photoUrl || !photoUrl.includes('drive.google.com')) return null;
  
  try {
    // Extract file ID from URL
    const match = photoUrl.match(/\/d\/([^\/]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w300-h300`;
    }
    return photoUrl;
  } catch (error) {
    console.error('Get thumbnail error:', error);
    return photoUrl;
  }
}

/** Get current academic year automatically */
function getCurrentAcademicYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // January is 0
  
  // Indonesian academic year: July to June
  // auto academic year
  // If before July, academic year is previousYear/currentYear
  if (month >= 7) {
    return `${year}/${year + 1}`;
  } else {
    return `${year - 1}/${year}`;
  }
}

/** Get student's schedule for today and calculate number of periods */
function getTodayScheduleCount(studentEmail) {
  try {
    const scheduleData = getStudentSchedule(studentEmail);
    if (!scheduleData || scheduleData.length === 0) {
      return 0;
    }
    
    // Get today's day name in Indonesian
    const daysInIndonesian = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
    const today = new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
    const todayIndonesian = daysInIndonesian[today];
    
    // Find today's schedule
    const todaySchedule = scheduleData.find(item => {
      const dayName = item.Hari ? item.Hari.toLowerCase() : '';
      return dayName === todayIndonesian;
    });
    
    if (!todaySchedule) {
      return 0;
    }
    
    // Count non-empty periods for today
    let count = 0;
    for (let i = 1; i <= 8; i++) {
      const subjectKey = i === 1 ? 'jam pertama' : `jam ke ${i}`;
      const subject = todaySchedule[subjectKey] || '';
      if (subject && subject.trim() !== '') {
        count++;
      }
    }
    
    return count;
  } catch (error) {
    console.error('Error getting today schedule count:', error);
    return 0;
  }
}

/** Get student's average grade from latest academic record */
function getStudentAverageGrade(studentId) {
  try {
    const result = getLatestStudentGrades(studentId);
    
    if (result.error) {
      return '0.0';
    }
    
    const grades = result.grades;
    let total = 0;
    let count = 0;
    
    // Calculate average using the same logic as in loadGradesData
    Object.values(grades).forEach(gradeData => {
      const numericGrade = gradeData.numeric;
      if (numericGrade !== 'n/a' && !isNaN(parseFloat(numericGrade))) {
        total += parseFloat(numericGrade);
        count++;
      }
    });
    
    // Return with 1 decimal place to match the modal display
    return count > 0 ? (total / count).toFixed(1) : '0.0';
  } catch (error) {
    console.error('Error getting average grade:', error);
    return '0.0';
  }
}

/** Get total number of subjects for student from latest academic record */
function getTotalSubjects(studentId) {
  try {
    const result = getLatestStudentGrades(studentId);
    
    if (result.error) {
      return 0;
    }
    
    const grades = result.grades;
    return Object.keys(grades).length;
  } catch (error) {
    console.error('Error getting total subjects:', error);
    return 0;
  }
}