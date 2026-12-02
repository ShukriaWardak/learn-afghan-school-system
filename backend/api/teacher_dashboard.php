<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/auth.php';

requestMethod('GET');
$pdo = database();
$user = authenticatedUser($pdo, allowTeacher: true);
if ($user['role'] !== 'teacher') respond(403, ['error'=>'Teacher access required.']);

try {
    $pdo->beginTransaction();
    $profile = $pdo->prepare("SELECT p.id, p.code, p.full_name, b.name AS branch, z.name AS zone
        FROM teacher_accounts ta JOIN personnel p ON p.id=ta.personnel_id
        JOIN branches b ON b.id=p.branch_id JOIN zones z ON z.id=b.zone_id
        WHERE ta.user_id=? AND p.kind='teacher' AND p.status='active' AND b.status='active'");
    $profile->execute([$user['id']]);
    $teacher = $profile->fetch();
    if (!$teacher) {
        $pdo->rollBack();
        respond(403, ['error'=>'Your teacher profile is unavailable. Contact the super administrator.']);
    }

    $scope = ' FROM teacher_assignments a
        JOIN class_register c ON c.id=a.class_id
        JOIN personnel p ON p.id=a.personnel_id AND p.branch_id=c.branch_id';
    $where = ' WHERE a.personnel_id=? AND c.active=1';
    $assignments = $pdo->prepare('SELECT a.id, a.subject, c.id AS class_id, c.academic_year, c.grade_level, c.section'
        .$scope.$where.' ORDER BY c.academic_year DESC,c.grade_level,c.section,a.subject,a.id');
    $assignments->execute([$teacher['id']]);
    $classes = $assignments->fetchAll();

    $students = [];
    if (isset($_GET['class_id'])) {
        $classId = filter_var($_GET['class_id'], FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]);
        if (!$classId) throw new InvalidArgumentException('Select a valid class.');
        if (!in_array($classId, array_map('intval', array_column($classes,'class_id')), true)) {
            $pdo->rollBack();
            respond(403, ['error'=>'This class is outside your assignments.']);
        }
        $date = $_GET['date'] ?? '';
        $parsed = is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date) ? DateTimeImmutable::createFromFormat('!Y-m-d', $date) : false;
        if (!$parsed || $parsed->format('Y-m-d') !== $date) {
            throw new InvalidArgumentException('Use a valid attendance date.');
        }
        $roster = $pdo->prepare("SELECT DISTINCT s.student_code,s.full_name,attendance.status AS attendance
            FROM class_enrollments e JOIN students s ON s.id=e.student_id
            JOIN class_register c ON c.id=e.class_id AND c.branch_id=s.branch_id
            LEFT JOIN student_attendance attendance ON attendance.student_id=s.id AND attendance.attendance_date=?
            WHERE e.class_id=? AND s.status='active' ORDER BY s.full_name,s.student_code");
        $roster->execute([$date,$classId]);
        $students = $roster->fetchAll();
    }
    $pdo->commit();
    unset($teacher['id']);
    respond(200, ['teacher'=>$teacher,'assignments'=>$classes,'students'=>$students]);
} catch (InvalidArgumentException $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    respond(400, ['error'=>$error->getMessage()]);
} catch (PDOException $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('LEARN teacher dashboard read failed');
    respond(503, ['error'=>'Teacher dashboard unavailable. Ask your administrator to verify migrations 005, 009 and 010.']);
}
