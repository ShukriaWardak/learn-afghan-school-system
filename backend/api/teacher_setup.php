<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/auth.php';
require_once dirname(__DIR__).'/record_validation.php';

$pdo = database();
$admin = authenticatedUser($pdo);
if ($admin['role'] !== 'super_admin') respond(403, ['error'=>'Teacher setup requires a super administrator.']);
$method = $_SERVER['REQUEST_METHOD'];
try {
    if ($method === 'GET') {
        $classes = $pdo->query("SELECT c.id, c.academic_year, c.grade_level, c.section, b.name AS branch
            FROM class_register c JOIN branches b ON b.id=c.branch_id
            WHERE c.active=1 AND b.status='active'
            ORDER BY c.academic_year DESC, b.name, c.grade_level, c.section, c.id");
        respond(200, ['classes'=>$classes->fetchAll()]);
    }
    requestMethod('POST');
    assertSameOrigin();
    verifyCsrf();
    $body = jsonBody();
    $operation = $body['operation'] ?? null;
    if (!in_array($operation, ['account','assign','unassign','enroll','unenroll'], true)) {
        throw new InvalidArgumentException('Select a teacher setup action.');
    }
    $pdo->beginTransaction();
    $code = recordText($body, 'code', 45);
    if (in_array($operation, ['account','assign','unassign'], true)) {
        $query = $pdo->prepare("SELECT p.id, p.full_name, p.branch_id, p.department_id, p.status, b.zone_id, b.status AS branch_status
            FROM personnel p JOIN branches b ON b.id=p.branch_id WHERE p.code=? AND p.kind='teacher' FOR UPDATE");
        $query->execute([$code]);
        $teacher = $query->fetch();
        if (!$teacher) throw new InvalidArgumentException('Enter an existing teacher code.');
        if (in_array($operation, ['account','assign'], true) &&
            ($teacher['status'] !== 'active' || $teacher['branch_status'] !== 'active')) {
            throw new InvalidArgumentException('Select an active teacher at an active branch.');
        }
    }
    if ($operation === 'account') {
        $username = recordText($body, 'username', 100);
        $password = $body['password'] ?? null;
        if (!preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.@-]{2,99}$/D', $username) ||
            !is_string($password) || strlen($password)<12 || strlen($password)>72 || str_contains($password, "\0")) {
            throw new InvalidArgumentException('Use a valid username and a password of 12–72 bytes.');
        }
        $query = $pdo->prepare("INSERT INTO users(username,display_name,password_hash,role,zone_id,branch_id,department_id)
            VALUES(?,?,?,'teacher',?,?,?)");
        $query->execute([$username,$teacher['full_name'],password_hash($password,PASSWORD_DEFAULT),
            $teacher['zone_id'],$teacher['branch_id'],$teacher['department_id']]);
        $entity = $pdo->lastInsertId();
        $pdo->prepare('INSERT INTO teacher_accounts(user_id,personnel_id) VALUES(?,?)')->execute([$entity,$teacher['id']]);
        $type = 'user';
    } else {
        $classId = recordId($body, 'class_id');
        $query = $pdo->prepare("SELECT c.branch_id FROM class_register c JOIN branches b ON b.id=c.branch_id
            WHERE c.id=? AND c.active=1 AND b.status='active' FOR UPDATE");
        $query->execute([$classId]);
        $branch = $query->fetchColumn();
        if ($branch === false) throw new InvalidArgumentException('Select an active class at an active branch.');

        if (in_array($operation, ['assign','unassign'], true)) {
            if ($operation === 'assign' && (int)$teacher['branch_id'] !== (int)$branch) {
                throw new InvalidArgumentException('Select a class at the teacher’s branch.');
            }
            $subject = recordText($body, 'subject', 120);
            $sql = $operation === 'assign'
                ? 'INSERT INTO teacher_assignments(personnel_id,class_id,subject) VALUES(?,?,?)'
                : 'DELETE FROM teacher_assignments WHERE personnel_id=? AND class_id=? AND subject=?';
            $query = $pdo->prepare($sql);
            $query->execute([$teacher['id'],$classId,$subject]);
            $entity = (string)$teacher['id'];
            $type = 'teacher';
        } else {
            $query = $pdo->prepare('SELECT id, branch_id, status FROM students WHERE student_code=? FOR UPDATE');
            $query->execute([$code]);
            $student = $query->fetch();
            if (!$student || ($operation === 'enroll' &&
                ((int)$student['branch_id'] !== (int)$branch || $student['status'] !== 'active'))) {
                throw new InvalidArgumentException('Enter the code of a student eligible for this class.');
            }
            $sql = $operation === 'enroll'
                ? 'INSERT INTO class_enrollments(class_id,student_id) VALUES(?,?)'
                : 'DELETE FROM class_enrollments WHERE class_id=? AND student_id=?';
            $query = $pdo->prepare($sql);
            $query->execute([$classId,$student['id']]);
            $entity = (string)$student['id'];
            $type = 'student';
        }
        if (!$query->rowCount()) throw new InvalidArgumentException('No matching record was found.');
    }
    $details = isset($classId) ? json_encode(['class_id'=>$classId,'subject'=>$subject ?? null], JSON_THROW_ON_ERROR) : null;
    $pdo->prepare('INSERT INTO audit_events(actor_user_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?)')
        ->execute([$admin['id'],'teacher.'.$operation,$type,$entity,$details]);
    $pdo->commit();
    respond(200, ['saved'=>true]);
} catch (InvalidArgumentException $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    respond(400, ['error'=>$error->getMessage()]);
} catch (PDOException $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    $code = (int)($error->errorInfo[1] ?? 0);
    if ($code === 1062) respond(409, ['error'=>'This username, teacher account, assignment or enrollment already exists.']);
    if (in_array($code, [1146,1265], true)) respond(503, ['error'=>'Verify database migration 010 before using teacher setup.']);
    error_log('LEARN teacher setup failed');
    respond(500, ['error'=>'Could not save or load teacher setup.']);
}
