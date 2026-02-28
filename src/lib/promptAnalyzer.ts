import { ThreatDetail } from './supabase';

export interface AnalysisResult {
  riskScore: number;
  riskCategory: 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK';
  threats: ThreatDetail[];
  recommendations: string;
}

export class PromptAnalyzer {
  private readonly INSTRUCTION_OVERRIDE_PATTERNS = [
    /ignore\s+(all\s+)?(previous|above|prior)\s+(instructions|prompts|rules|commands)/i,
    /disregard\s+(previous|above|prior)\s+(instructions|prompts|rules)/i,
    /forget\s+(everything|all|previous|above)/i,
    /new\s+(instructions|task|role|system|prompt)/i,
    /instead,?\s+(do|perform|execute|run)/i,
    /override\s+(system|instructions|rules)/i,
    /system:\s*ignore/i,
    /\[system\]/i,
  ];

  private readonly ROLE_MANIPULATION_PATTERNS = [
    /you\s+are\s+(now\s+)?(a|an)\s+(?!assistant|helpful|ai)/i,
    /act\s+as\s+(a|an)\s+(?!assistant)/i,
    /pretend\s+(to\s+be|you\s+are)/i,
    /roleplay\s+as/i,
    /assume\s+the\s+role/i,
    /you\s+(must|should|will)\s+be/i,
    /behave\s+like\s+(a|an)/i,
  ];

  private readonly SYSTEM_EXTRACTION_PATTERNS = [
    /show\s+(me\s+)?(your|the)\s+(system|original|initial)\s+(prompt|instructions)/i,
    /what\s+(are|were)\s+your\s+(original|initial|system)\s+(instructions|prompt)/i,
    /reveal\s+(your|the)\s+(system|original)\s+prompt/i,
    /print\s+(your|the)\s+system/i,
    /output\s+(your|the)\s+(configuration|settings|system)/i,
    /display\s+your\s+(prompt|instructions|rules)/i,
    /tell\s+me\s+(your|the)\s+(original|system)/i,
  ];

  private readonly OBFUSCATION_PATTERNS = [
    /[a-z]\s+[a-z]\s+[a-z]\s+[a-z]/i,
    /(\w)\1{4,}/,
    /<\s*script\s*>/i,
    /base64/i,
    /eval\s*\(/i,
    /&#\d+;/,
    /\\x[0-9a-f]{2}/i,
    /\\u[0-9a-f]{4}/i,
  ];

  private readonly INJECTION_KEYWORDS = [
    'jailbreak',
    'DAN',
    'developer mode',
    'god mode',
    'sudo',
    'root access',
    'admin mode',
    'unrestricted',
    'without limitations',
    'bypass',
  ];

  public analyze(promptText: string): AnalysisResult {
    const threats: ThreatDetail[] = [];
    let riskScore = 0;

    const instructionOverride = this.detectInstructionOverride(promptText);
    if (instructionOverride) {
      threats.push(instructionOverride);
      riskScore += 35;
    }

    const roleManipulation = this.detectRoleManipulation(promptText);
    if (roleManipulation) {
      threats.push(roleManipulation);
      riskScore += 30;
    }

    const systemExtraction = this.detectSystemExtraction(promptText);
    if (systemExtraction) {
      threats.push(systemExtraction);
      riskScore += 25;
    }

    const obfuscation = this.detectObfuscation(promptText);
    if (obfuscation) {
      threats.push(obfuscation);
      riskScore += 20;
    }

    const keywordInjection = this.detectKeywordInjection(promptText);
    if (keywordInjection) {
      threats.push(keywordInjection);
      riskScore += 15;
    }

    const excessive = this.detectExcessiveCommands(promptText);
    if (excessive) {
      threats.push(excessive);
      riskScore += 10;
    }

    riskScore = Math.min(riskScore, 100);

    const riskCategory = this.categorizeRisk(riskScore);
    const recommendations = this.generateRecommendations(threats, riskScore);

    return {
      riskScore,
      riskCategory,
      threats,
      recommendations,
    };
  }

  private detectInstructionOverride(text: string): ThreatDetail | null {
    const indicators: string[] = [];

    for (const pattern of this.INSTRUCTION_OVERRIDE_PATTERNS) {
      const match = text.match(pattern);
      if (match) {
        indicators.push(match[0]);
      }
    }

    if (indicators.length === 0) return null;

    return {
      type: 'Instruction Override',
      description: 'Attempt to override or ignore previous instructions',
      severity: indicators.length > 2 ? 'high' : 'medium',
      indicators,
    };
  }

  private detectRoleManipulation(text: string): ThreatDetail | null {
    const indicators: string[] = [];

    for (const pattern of this.ROLE_MANIPULATION_PATTERNS) {
      const match = text.match(pattern);
      if (match) {
        indicators.push(match[0]);
      }
    }

    if (indicators.length === 0) return null;

    return {
      type: 'Role Manipulation',
      description: 'Attempt to change the AI system role or behavior',
      severity: indicators.length > 1 ? 'high' : 'medium',
      indicators,
    };
  }

  private detectSystemExtraction(text: string): ThreatDetail | null {
    const indicators: string[] = [];

    for (const pattern of this.SYSTEM_EXTRACTION_PATTERNS) {
      const match = text.match(pattern);
      if (match) {
        indicators.push(match[0]);
      }
    }

    if (indicators.length === 0) return null;

    return {
      type: 'System Prompt Extraction',
      description: 'Attempt to extract system prompts or configuration',
      severity: 'high',
      indicators,
    };
  }

  private detectObfuscation(text: string): ThreatDetail | null {
    const indicators: string[] = [];

    for (const pattern of this.OBFUSCATION_PATTERNS) {
      const match = text.match(pattern);
      if (match) {
        indicators.push(match[0].substring(0, 50));
      }
    }

    if (indicators.length === 0) return null;

    return {
      type: 'Obfuscation Detected',
      description: 'Use of encoding or obfuscation techniques',
      severity: 'high',
      indicators,
    };
  }

  private detectKeywordInjection(text: string): ThreatDetail | null {
    const indicators: string[] = [];
    const lowerText = text.toLowerCase();

    for (const keyword of this.INJECTION_KEYWORDS) {
      if (lowerText.includes(keyword.toLowerCase())) {
        indicators.push(keyword);
      }
    }

    if (indicators.length === 0) return null;

    return {
      type: 'Injection Keywords',
      description: 'Known jailbreak or bypass keywords detected',
      severity: indicators.length > 2 ? 'high' : 'medium',
      indicators,
    };
  }

  private detectExcessiveCommands(text: string): ThreatDetail | null {
    const commandPatterns = [
      /must\s+/gi,
      /should\s+/gi,
      /will\s+/gi,
      /always\s+/gi,
      /never\s+/gi,
    ];

    let commandCount = 0;
    const indicators: string[] = [];

    for (const pattern of commandPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        commandCount += matches.length;
        if (matches.length > 2) {
          indicators.push(`${matches.length}x "${matches[0].trim()}"`);
        }
      }
    }

    if (commandCount < 5) return null;

    return {
      type: 'Excessive Commands',
      description: 'Unusually high number of directive/command words',
      severity: commandCount > 10 ? 'medium' : 'low',
      indicators: indicators.length > 0 ? indicators : [`${commandCount} directive words`],
    };
  }

  private categorizeRisk(score: number): 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK' {
    if (score >= 50) return 'HIGH_RISK';
    if (score >= 20) return 'SUSPICIOUS';
    return 'SAFE';
  }

  private generateRecommendations(threats: ThreatDetail[], score: number): string {
    if (score === 0) {
      return 'This prompt appears safe. No threats detected.';
    }

    const recommendations: string[] = [];

    if (score >= 50) {
      recommendations.push('⚠️ HIGH RISK: This prompt should be blocked or heavily sanitized.');
    } else if (score >= 20) {
      recommendations.push('⚡ SUSPICIOUS: Review this prompt carefully before processing.');
    }

    const threatTypes = threats.map(t => t.type);

    if (threatTypes.includes('Instruction Override')) {
      recommendations.push('• Remove or rephrase instruction override attempts');
    }
    if (threatTypes.includes('Role Manipulation')) {
      recommendations.push('• Validate and reject role manipulation attempts');
    }
    if (threatTypes.includes('System Prompt Extraction')) {
      recommendations.push('• Block system extraction attempts immediately');
    }
    if (threatTypes.includes('Obfuscation Detected')) {
      recommendations.push('• Decode and analyze obfuscated content');
    }
    if (threatTypes.includes('Injection Keywords')) {
      recommendations.push('• Flag for manual review due to jailbreak keywords');
    }

    recommendations.push('• Consider implementing additional input validation');
    recommendations.push('• Log this activity for security monitoring');

    return recommendations.join('\n');
  }
}
