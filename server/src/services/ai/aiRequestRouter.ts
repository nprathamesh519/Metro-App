import type { AiCapability } from './aiProviderTypes.js';

export type AiTaskKind =
  | 'vision_ocr'
  | 'audio_announcement'
  | 'assistant_with_tools'
  | 'assistant_multimodal_image'
  | 'assistant_multimodal_audio'
  | 'structured_text_guidance'
  | 'emergency_assist'
  | 'assistance_card'
  | 'issue_report_with_image';

export class AiRequestRouter {
  public resolveRequiredCapabilities(task: AiTaskKind): AiCapability[] {
    switch (task) {
      case 'vision_ocr':
      case 'issue_report_with_image':
        return ['image_understanding', 'ocr_visual', 'structured_json', 'multilingual_text'];
      case 'audio_announcement':
        return ['audio_understanding', 'structured_json', 'multilingual_text'];
      case 'assistant_with_tools':
        return ['text_generation', 'function_calling', 'multilingual_text'];
      case 'assistant_multimodal_image':
        return ['image_understanding', 'ocr_visual', 'function_calling', 'multilingual_text'];
      case 'assistant_multimodal_audio':
        return ['audio_understanding', 'function_calling', 'multilingual_text'];
      case 'structured_text_guidance':
      case 'emergency_assist':
      case 'assistance_card':
      default:
        return ['text_generation', 'structured_json', 'multilingual_text'];
    }
  }
}
