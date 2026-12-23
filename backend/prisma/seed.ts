import { InstitutionStatus, PlanTier, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const DEFAULT_INSTITUTION_ID = 'default-institution';

async function main() {
  await prisma.institution.upsert({
    where: { id: DEFAULT_INSTITUTION_ID },
    update: {},
    create: {
      id: DEFAULT_INSTITUTION_ID,
      name: 'Default Institution',
      slug: 'default',
      status: InstitutionStatus.ACTIVE,
      plan: PlanTier.PRO,
      maxStudents: 10000,
    },
  });

  const institutionId = DEFAULT_INSTITUTION_ID;
  const hashedPassword = await bcrypt.hash('Admin@123', 12);
  const superAdminPassword = await bcrypt.hash('SuperAdmin@123', 12);
  const passwordCoord = await bcrypt.hash('Coord@123', 12);
  const passwordFaculty = await bcrypt.hash('Faculty@123', 12);
  const passwordStudent = await bcrypt.hash('Student@123', 12);

  await (prisma.user as any).upsert({
    where: { email: 'superadmin@apts.edu' },
    update: {},
    create: { institutionId, email: 'superadmin@apts.edu', password: superAdminPassword, name: 'Platform Super Admin', role: 'SUPER_ADMIN' },
  });

  await prisma.user.upsert({
    where: { email: 'admin@apts.edu' },
    update: {},
    create: { institutionId, email: 'admin@apts.edu', password: hashedPassword, name: 'College Admin', role: Role.ADMIN },
  });

  const cseDept = await prisma.department.upsert({
    where: { institutionId_code: { institutionId, code: 'CSE' } },
    update: {},
    create: { institutionId, code: 'CSE', name: 'Computer Science and Engineering', description: 'CSE Department' },
  });

  await prisma.department.upsert({ where: { institutionId_code: { institutionId, code: 'ECE' } }, update: {}, create: { institutionId, code: 'ECE', name: 'Electronics and Communication Engineering' } });
  await prisma.department.upsert({ where: { institutionId_code: { institutionId, code: 'ME' } }, update: {}, create: { institutionId, code: 'ME', name: 'Mechanical Engineering' } });
  await prisma.department.upsert({ where: { institutionId_code: { institutionId, code: 'CE' } }, update: {}, create: { institutionId, code: 'CE', name: 'Civil Engineering' } });
  await prisma.department.upsert({ where: { institutionId_code: { institutionId, code: 'EI' } }, update: {}, create: { institutionId, code: 'EI', name: 'Electronics and Instrumentation' } });

  const ay = await prisma.academicYear.upsert({
    where: { id: 'seed-ay-2023-2027' },
    update: {},
    create: { id: 'seed-ay-2023-2027', institutionId, startYear: 2023, endYear: 2027, label: '2023-2027' },
  });

  await prisma.user.upsert({
    where: { email: 'coordinator.cse@apts.edu' },
    update: {},
    create: { institutionId, email: 'coordinator.cse@apts.edu', password: passwordCoord, name: 'Dr. Coordinator CSE', role: Role.COORDINATOR },
  });

  const f1 = await prisma.user.upsert({ where: { email: 'faculty1.cse@apts.edu' }, update: {}, create: { institutionId, email: 'faculty1.cse@apts.edu', password: passwordFaculty, name: 'Faculty One', role: Role.FACULTY } });
  const f2 = await prisma.user.upsert({ where: { email: 'faculty2.cse@apts.edu' }, update: {}, create: { institutionId, email: 'faculty2.cse@apts.edu', password: passwordFaculty, name: 'Faculty Two', role: Role.FACULTY } });
  const f3 = await prisma.user.upsert({ where: { email: 'faculty3.cse@apts.edu' }, update: {}, create: { institutionId, email: 'faculty3.cse@apts.edu', password: passwordFaculty, name: 'Faculty Three', role: Role.FACULTY } });

  await prisma.facultyProfile.upsert({ where: { userId: f1.id }, update: {}, create: { institutionId, userId: f1.id, facultyId: 'FAC001', departmentId: cseDept.id, designation: 'Assistant Professor' } });
  await prisma.facultyProfile.upsert({ where: { userId: f2.id }, update: {}, create: { institutionId, userId: f2.id, facultyId: 'FAC002', departmentId: cseDept.id, designation: 'Assistant Professor' } });
  await prisma.facultyProfile.upsert({ where: { userId: f3.id }, update: {}, create: { institutionId, userId: f3.id, facultyId: 'FAC003', departmentId: cseDept.id, designation: 'Assistant Professor' } });

  const batch = await prisma.batch.upsert({
    where: { id: 'seed-batch-cse' },
    update: {},
    create: { id: 'seed-batch-cse', institutionId, departmentId: cseDept.id, academicYearId: ay.id, name: 'CSE 2023-2027' },
  });

  const sem5 = await prisma.semester.upsert({
    where: { id: 'seed-sem-5' },
    update: {},
    create: { id: 'seed-sem-5', institutionId, batchId: batch.id, number: 5, name: '5th Semester', startDate: new Date('2025-07-01'), endDate: new Date('2025-12-31'), isCurrent: true },
  });

  const s1 = await prisma.user.upsert({ where: { email: 'student1@apts.edu' }, update: {}, create: { institutionId, email: 'student1@apts.edu', password: passwordStudent, name: 'Student One', role: Role.STUDENT } });
  const s2 = await prisma.user.upsert({ where: { email: 'student2@apts.edu' }, update: {}, create: { institutionId, email: 'student2@apts.edu', password: passwordStudent, name: 'Student Two', role: Role.STUDENT } });
  const s3 = await prisma.user.upsert({ where: { email: 'student3@apts.edu' }, update: {}, create: { institutionId, email: 'student3@apts.edu', password: passwordStudent, name: 'Student Three', role: Role.STUDENT } });

  await prisma.studentProfile.upsert({ where: { userId: s1.id }, update: {}, create: { institutionId, userId: s1.id, studentId: 'CS2023001', batchId: batch.id, currentSemesterId: sem5.id } });
  await prisma.studentProfile.upsert({ where: { userId: s2.id }, update: {}, create: { institutionId, userId: s2.id, studentId: 'CS2023002', batchId: batch.id, currentSemesterId: sem5.id } });
  await prisma.studentProfile.upsert({ where: { userId: s3.id }, update: {}, create: { institutionId, userId: s3.id, studentId: 'CS2023003', batchId: batch.id, currentSemesterId: sem5.id } });

  await prisma.settings.upsert({ where: { institutionId_key: { institutionId, key: 'max_team_size' } }, update: {}, create: { institutionId, key: 'max_team_size', value: '4' } });
  await prisma.settings.upsert({ where: { institutionId_key: { institutionId, key: 'min_team_size' } }, update: {}, create: { institutionId, key: 'min_team_size', value: '1' } });
  await prisma.settings.upsert({ where: { institutionId_key: { institutionId, key: 'abstract_max_words' } }, update: {}, create: { institutionId, key: 'abstract_max_words', value: '500' } });
  await prisma.settings.upsert({ where: { institutionId_key: { institutionId, key: 'plagiarism_threshold' } }, update: {}, create: { institutionId, key: 'plagiarism_threshold', value: '30' } });

  console.log('Seed data inserted successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
