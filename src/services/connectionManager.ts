/* eslint-disable @typescript-eslint/no-explicit-any */
// userStorageService.ts
export class UserStorageService {
    static saveAssessment(userId: string, assessment: any) {
      const key = `assessments_${userId}`;
      const existing = this.getAssessments(userId);
      existing.push(assessment);
      localStorage.setItem(key, JSON.stringify(existing.slice(-20)));
    }
    
    static getAssessments(userId: string): any[] {
      const key = `assessments_${userId}`;
      return JSON.parse(localStorage.getItem(key) || '[]');
    }
    
    static clearUserData(userId: string) {
      // Clear all user-specific keys
    }
  }