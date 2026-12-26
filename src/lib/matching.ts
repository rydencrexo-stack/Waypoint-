import type {
  Assignment,
  DisputeRecord,
  MatchRecommendation,
  Project,
  ReputationBreakdown,
  ReviewRecord,
  SkillAssessmentAttempt,
  StudentProfile,
} from '../types/waypoint';

function normalize(s: string): string {
  return s.trim().toLowerCase();
}

function skillOverlap(a: string[], b: string[]): { matched: string[]; missing: string[]; ratio: number } {
  const bNorm = new Set(b.map(normalize));
  const matched = a.filter((sk) => bNorm.has(normalize(sk)));
  const aNorm = new Set(a.map(normalize));
  const missing = b.filter((sk) => !aNorm.has(normalize(sk)));
  const ratio = b.length > 0 ? matched.length / b.length : 0;
  return { matched, missing, ratio };
}

function experienceRank(level: string): number {
  const l = normalize(level);
  if (l.includes('multiple')) return 3;
  if (l.includes('few') || l.includes('intermediate')) return 2;
  if (l.includes('academic') || l.includes('beginner')) return 1;
  return 0;
}

/**
 * Transparent deterministic rule-based Opportunity Matching for Students.
 * Produces explainable reasons grounded strictly in real profile + project fields.
 */
export function matchProjectsForStudent(
  student: StudentProfile,
  projects: Project[],
  appliedProjectIds: Set<string>
): MatchRecommendation<Project>[] {
  const openProjects = projects.filter(
    (p) => p.status === 'open' && !appliedProjectIds.has(p.id)
  );

  return openProjects
    .map((project) => {
      let score = 0;
      const reasons: string[] = [];

      // 1. Skills match (45 pts)
      const overlap = skillOverlap(student.skills || [], project.requiredSkills || []);
      const verifiedOverlap = skillOverlap(student.verifiedSkills || [], project.requiredSkills || []);
      if (project.requiredSkills.length > 0) {
        score += Math.round(overlap.ratio * 40);
        if (overlap.matched.length > 0) {
          reasons.push(`Matches ${overlap.matched.length}/${project.requiredSkills.length} required skills (${overlap.matched.slice(0, 3).join(', ')})`);
        }
      }
      if (verifiedOverlap.matched.length > 0) {
        score += Math.min(10, verifiedOverlap.matched.length * 5);
        reasons.push(`Verified skill badge in ${verifiedOverlap.matched.join(', ')}`);
      }

      // 2. Category / Interests alignment (15 pts)
      const prefCats = new Set((student.preferredCategories || []).map(normalize));
      const interests = (student.interests || []).map(normalize);
      if (prefCats.has(normalize(project.category))) {
        score += 15;
        reasons.push(`Matches preferred category: ${project.category}`);
      } else if (interests.some((i) => normalize(project.title + ' ' + project.category).includes(i))) {
        score += 8;
        reasons.push('Aligned with your listed interests');
      }

      // 3. Work preference match (10 pts)
      const pref = normalize(student.workPreference || '');
      if (pref.includes('no preference') || !pref) {
        score += 8;
      } else if (
        (pref.includes('remote') && project.workMode === 'remote') ||
        (pref.includes('hybrid') && project.workMode === 'hybrid') ||
        (pref.includes('on-site') && project.workMode === 'onsite')
      ) {
        score += 10;
        reasons.push(`Matches your ${project.workMode} work preference`);
      }

      // 4. Budget preference (10 pts)
      if (student.expectedBudgetMin || student.expectedBudgetMax) {
        const min = student.expectedBudgetMin ?? 0;
        const max = student.expectedBudgetMax ?? Number.MAX_SAFE_INTEGER;
        if (project.budget >= min && project.budget <= max) {
          score += 10;
          reasons.push(`Within your target budget range`);
        }
      } else {
        score += 5;
      }

      // 5. Experience fit (10 pts)
      const stuExp = experienceRank(student.experienceLevel || '');
      const reqExp = experienceRank(project.experienceLevel || '');
      if (reqExp === 0 || stuExp >= reqExp) {
        score += 10;
        if (stuExp >= 2) reasons.push('Suited to your project experience level');
      }

      // 6. Portfolio / Verification boost (10 pts)
      const hasLinks = Object.values(student.portfolioLinks || {}).some(Boolean);
      if (hasLinks) score += 5;
      if (student.completedProjects > 0) score += 5;

      // Deadline urgency note
      if (project.deadline) {
        const daysLeft = Math.ceil((new Date(project.deadline).getTime() - Date.now()) / 86400000);
        if (daysLeft > 0 && daysLeft <= 7 && (student.availability || '').includes('20')) {
          reasons.push('Short deadline fits your higher weekly availability');
        }
      }

      return {
        item: project,
        score: Math.min(100, Math.max(0, score)),
        reasons: reasons.length > 0 ? reasons : ['Open project accepting applications'],
        mode: 'rule-based' as const,
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Transparent deterministic Talent Matching for Businesses & Instant Talent Match.
 */
export function matchStudentsForCriteria(
  students: StudentProfile[],
  criteria: {
    requiredSkills: string[];
    budget?: number;
    availability?: string;
    workMode?: string;
    experienceLevel?: string;
  },
  reviews: ReviewRecord[] = [],
  assessments: SkillAssessmentAttempt[] = []
): MatchRecommendation<StudentProfile>[] {
  const passedByUser = new Map<string, Set<string>>();
  for (const a of assessments) {
    if (!a.passed) continue;
    if (!passedByUser.has(a.userId)) passedByUser.set(a.userId, new Set());
    passedByUser.get(a.userId)!.add(normalize(a.skill));
  }

  return students
    .filter((s) => s.status !== 'suspended' && s.onboardingStatus === 'completed')
    .map((student) => {
      let score = 0;
      const reasons: string[] = [];

      // 1. Skill overlap (45 pts)
      const overlap = skillOverlap(student.skills || [], criteria.requiredSkills || []);
      if (criteria.requiredSkills.length > 0) {
        score += Math.round(overlap.ratio * 45);
        if (overlap.matched.length > 0) {
          reasons.push(`Covers ${overlap.matched.length}/${criteria.requiredSkills.length} required skills (${overlap.matched.slice(0, 3).join(', ')})`);
        }
      } else {
        score += 20;
      }

      // 2. Verified skill badges (15 pts)
      const userBadges = passedByUser.get(student.userId) || new Set<string>();
      const verifiedHits = (criteria.requiredSkills || []).filter(
        (sk) =>
          userBadges.has(normalize(sk)) ||
          (student.verifiedSkills || []).some((v) => normalize(v) === normalize(sk))
      );
      if (verifiedHits.length > 0) {
        score += Math.min(15, verifiedHits.length * 8);
        reasons.push(`Verified assessment badge: ${verifiedHits.join(', ')}`);
      }

      // 3. Rating & completed projects (20 pts)
      const stuReviews = reviews.filter((r) => r.revieweeId === student.userId && !r.hidden);
      if (stuReviews.length > 0) {
        const avg = stuReviews.reduce((acc, r) => acc + r.rating, 0) / stuReviews.length;
        score += Math.round((avg / 5) * 12);
        reasons.push(`${avg.toFixed(1)}/5.0 rating from ${stuReviews.length} review${stuReviews.length === 1 ? '' : 's'}`);
      }
      if (student.completedProjects > 0) {
        score += Math.min(8, student.completedProjects * 2);
        reasons.push(`${student.completedProjects} completed WAYPOINT project${student.completedProjects === 1 ? '' : 's'}`);
      }

      // 4. Availability match (10 pts)
      if (criteria.availability && criteria.availability !== 'Any') {
        if (normalize(student.availability || '') === normalize(criteria.availability)) {
          score += 10;
          reasons.push(`Available ${student.availability}`);
        }
      } else if (student.availability) {
        score += 6;
      }

      // 5. Budget fit (10 pts)
      if (criteria.budget && student.expectedBudgetMin) {
        if (criteria.budget >= student.expectedBudgetMin) {
          score += 10;
          reasons.push('Within your project budget');
        }
      } else {
        score += 6;
      }

      return {
        item: student,
        score: Math.min(100, Math.max(0, score)),
        reasons: reasons.length > 0 ? reasons : ['Active student profile'],
        mode: 'rule-based' as const,
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Transparent WAYPOINT Reputation Score computed strictly from real database records.
 */
export function calculateStudentReputation(
  studentId: string,
  assignments: Assignment[],
  reviews: ReviewRecord[],
  assessments: SkillAssessmentAttempt[],
  disputes: DisputeRecord[]
): ReputationBreakdown {
  const myAssignments = assignments.filter((a) => a.studentId === studentId);
  const completed = myAssignments.filter((a) => a.status === 'completed');
  const myReviews = reviews.filter((r) => r.revieweeId === studentId && !r.hidden);
  const passedSkills = new Set(
    assessments.filter((a) => a.userId === studentId && a.passed).map((a) => normalize(a.skill))
  );
  const myDisputes = disputes.filter((d) => d.studentId === studentId);

  // Repeat hires: businesses that hired this student more than once
  const bizCounts = new Map<string, number>();
  for (const a of myAssignments) {
    bizCounts.set(a.businessId, (bizCounts.get(a.businessId) || 0) + 1);
  }
  let repeatHires = 0;
  bizCounts.forEach((c) => {
    if (c > 1) repeatHires += c - 1;
  });

  // On-time completion rate
  let onTimeCount = 0;
  for (const a of completed) {
    if (!a.deadline || !a.completedAt) {
      onTimeCount += 1;
    } else if (new Date(a.completedAt).getTime() <= new Date(a.deadline).getTime() + 86400000) {
      onTimeCount += 1;
    }
  }
  const onTimeRate = completed.length > 0 ? Math.round((onTimeCount / completed.length) * 100) : 0;

  const avgRating =
    myReviews.length > 0
      ? myReviews.reduce((acc, r) => acc + r.rating, 0) / myReviews.length
      : 0;

  // Weighted formula summing to max 100
  const ratingPoints = myReviews.length > 0 ? (avgRating / 5) * 35 : 0;
  const projectPoints = Math.min(25, completed.length * 5);
  const onTimePoints = completed.length > 0 ? (onTimeRate / 100) * 15 : 0;
  const skillPoints = Math.min(15, passedSkills.size * 5);
  const repeatPoints = Math.min(10, repeatHires * 5);
  const disputePenalty = Math.min(25, myDisputes.length * 8);

  const rawScore = ratingPoints + projectPoints + onTimePoints + skillPoints + repeatPoints - disputePenalty;
  const overallScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  return {
    userId: studentId,
    overallScore,
    completedProjects: completed.length,
    averageRating: Number(avgRating.toFixed(2)),
    onTimeRate,
    verifiedSkillsCount: passedSkills.size,
    disputeCount: myDisputes.length,
    repeatHires,
    reviewCount: myReviews.length,
    factors: [
      {
        label: 'Client Reviews',
        score: Math.round(ratingPoints),
        weight: 35,
        detail: myReviews.length > 0 ? `${avgRating.toFixed(1)}/5.0 across ${myReviews.length} reviews` : 'No reviews yet',
      },
      {
        label: 'Completed Projects',
        score: Math.round(projectPoints),
        weight: 25,
        detail: `${completed.length} completed (5 pts each, cap 25)`,
      },
      {
        label: 'On-Time Delivery',
        score: Math.round(onTimePoints),
        weight: 15,
        detail: completed.length > 0 ? `${onTimeRate}% delivered by deadline` : 'No completed projects yet',
      },
      {
        label: 'Verified Skills',
        score: Math.round(skillPoints),
        weight: 15,
        detail: `${passedSkills.size} assessment badge${passedSkills.size === 1 ? '' : 's'} (5 pts each, cap 15)`,
      },
      {
        label: 'Repeat Hiring',
        score: Math.round(repeatPoints),
        weight: 10,
        detail: `${repeatHires} repeat engagement${repeatHires === 1 ? '' : 's'}`,
      },
      {
        label: 'Dispute Deduction',
        score: -disputePenalty,
        weight: 0,
        detail: myDisputes.length > 0 ? `${myDisputes.length} dispute record${myDisputes.length === 1 ? '' : 's'} (-8 each)` : 'Clean record',
      },
    ],
  };
}
