import type {
  AccessibilityIssueCategoryId,
  AssistanceNeedId,
  FeatureId,
  JourneyStage,
  PassengerProfileId,
  RecoveryScenario,
  SupportedLanguage,
} from '@shared/types';

export interface TranslationDictionary {
  brand: {
    name: string;
    subtitle: string;
    tagline: string;
    phaseBadge: string;
    skipToMain: string;
  };
  languages: Record<SupportedLanguage, string>;
  nav: {
    primarySection: string;
    aiModulesSection: string;
    supportSection: string;
    moreMenu: string;
    closeMenu: string;
    home: string;
    journeyPlanner: string;
    visualNavigator: string;
    announcementInterpreter: string;
    aiAssistant: string;
    journeyRecovery: string;
    smartAssistanceCard: string;
    issueReporting: string;
    preferences: string;
    aboutResponsibleAi: string;
    bottomHome: string;
    bottomPlanner: string;
    bottomVisual: string;
    bottomAssistant: string;
    bottomPreferences: string;
  };
  status: {
    ready: string;
    upcoming: string;
    online: string;
    offline: string;
    apiConnected: string;
    apiDisconnected: string;
    geminiReady: string;
    geminiUnconfigured: string;
    transitUnpopulated: string;
    transitLoaded: string;
    checking: string;
  };
  journeyStages: Record<JourneyStage, string>;
  home: {
    heroTitle: string;
    heroDescription: string;
    listenWelcome: string;
    welcomeSpokenText: string;
    languageLabel: string;
    originLabel: string;
    originPlaceholder: string;
    destinationLabel: string;
    destinationPlaceholder: string;
    swapStations: string;
    saveDraftAction: string;
    clearDraftAction: string;
    draftSavedMessage: string;
    plannerNotice: string;
    journeySummaryTitle: string;
    journeySummaryEmpty: string;
    journeySummaryActive: string;
    currentStationLabel: string;
    openPlannerAction: string;
    openRecoveryAction: string;
    primaryActionsTitle: string;
    visualNavTitle: string;
    visualNavDesc: string;
    visualNavCta: string;
    assistantTitle: string;
    assistantDesc: string;
    assistantCta: string;
    preferencesSummaryTitle: string;
    editPreferencesCta: string;
    activeProfileLabel: string;
    activeAccessibilityLabel: string;
    noAccessibilityFlags: string;
    featureAvailabilityTitle: string;
    featureAvailabilityDesc: string;
    connectivityTitle: string;
    networkLabel: string;
    backendHealthLabel: string;
    geminiServiceLabel: string;
    transitDataLabel: string;
    responsibleAiTitle: string;
    responsibleAiSummary: string;
    learnMoreCta: string;
  };
  profiles: Record<
    PassengerProfileId,
    {
      label: string;
      description: string;
    }
  >;
  preferenceFlags: {
    avoidStairs: { label: string; description: string };
    preferStepFree: { label: string; description: string };
    minimizeWalking: { label: string; description: string };
    simplifiedInstructions: { label: string; description: string };
    largeText: { label: string; description: string };
    voiceAssistance: { label: string; description: string };
  };
  preferencesPage: {
    title: string;
    subtitle: string;
    voluntaryNoticeTitle: string;
    voluntaryNoticeBody: string;
    profileSectionTitle: string;
    profileSectionDesc: string;
    applyProfileDefaultsLabel: string;
    accessibilitySectionTitle: string;
    accessibilitySectionDesc: string;
    languageSectionTitle: string;
    languageSectionDesc: string;
    resetButton: string;
    savedBanner: string;
    resetBanner: string;
    lastUpdatedLabel: string;
    neverUpdated: string;
  };
  aiGuidance: {
    observedTitle: string;
    noObservations: string;
    meaningTitle: string;
    nextActionTitle: string;
    noNextActions: string;
    accessibilityTitle: string;
    noAccessibilityNotes: string;
    evidenceTitle: string;
    confirmationTitle: string;
    noUnknowns: string;
    clarificationTitle: string;
    staffConfirmationAlert: string;
    evidenceLabels: {
      VERIFIED: string;
      OBSERVED: string;
      UNCONFIRMED: string;
    };
    sourceRefPrefix: string;
    playVoice: string;
    stopVoice: string;
    voiceUnavailable: string;
    metaModelLabel: string;
    metaLatencyLabel: string;
    metaTokensLabel: string;
    downgradedNote: string;
    traceTitle: string;
    tracePreferencesLabel: string;
    traceToolsLabel: string;
    traceNoTools: string;
    traceUnknownsLabel: string;
  };
  transit: {
    searchPlaceholder: string;
    searchInputPlaceholder: string;
    noStationsMatch: string;
    interchangeBadge: string;
    nonOperationalBadge: string;
    stopsUnit: string;
    interchangeAt: string;
    sameStationBadge: string;
    routeUnavailableTitle: string;
    documentedAccessibilityTitle: string;
    liveConfirmationWarning: string;
    limitationsTitle: string;
    dataSourceLabel: string;
    verifiedOnLabel: string;
    unpopulatedMetricsNote: string;
    skippedNoticePrefix: string;
    showAllStops: string;
    hideAllStops: string;
    getOnLabel: string;
    getOffLabel: string;
    listenRoute: string;
    stopListen: string;
    detailsToggle: string;
  };
  journeyPlannerPage: {
    title: string;
    subtitle: string;
    originLabel: string;
    destinationLabel: string;
    swapBtn: string;
    calculateBtn: string;
    calculatingBtn: string;
    startJourneyBtn: string;
    journeyStartedBanner: string;
    currentStationSectionTitle: string;
    currentStationLabel: string;
    manualLocationNotice: string;
    preferenceSummaryTitle: string;
    recoveryLinkCta: string;
  };
  journeyRecoveryPage: {
    title: string;
    subtitle: string;
    scenarioLabel: string;
    scenarios: Record<RecoveryScenario, { label: string; description: string }>;
    currentStationLabel: string;
    destinationLabel: string;
    calculateRecoveryBtn: string;
    calculatingBtn: string;
    applyRecoveryBtn: string;
    appliedBanner: string;
    aiExplanationTitle: string;
    aiUnavailablePrefix: string;
    noRealTimeTrainNote: string;
  };
  visualNavigatorPage: {
    title: string;
    subtitle: string;
    privacyNote: string;
    capturePhotoBtn: string;
    uploadImageBtn: string;
    replaceImageBtn: string;
    removeImageBtn: string;
    supportedFormatsHint: string;
    previewAlt: string;
    compressedInfo: string;
    journeyStageLabel: string;
    currentStationLabel: string;
    currentStationPlaceholder: string;
    questionLabel: string;
    questionPlaceholder: string;
    analyzeBtn: string;
    analyzingBtn: string;
    cancelBtn: string;
    retryBtn: string;
    followUpTitle: string;
    followUpPlaceholder: string;
    followUpBtn: string;
    unconfiguredNotice: string;
    noImageSelectedError: string;
    cancelledMessage: string;
  };
  assistantPage: {
    title: string;
    subtitle: string;
    contextBannerTitle: string;
    journeyStageLabel: string;
    currentStationLabel: string;
    currentStationPlaceholder: string;
    attachImageBtn: string;
    removeAttachmentBtn: string;
    messageLabel: string;
    messagePlaceholder: string;
    sendBtn: string;
    sendingBtn: string;
    cancelBtn: string;
    retryBtn: string;
    resetConversationBtn: string;
    emptyStateTitle: string;
    emptyStateBody: string;
    unconfiguredNotice: string;
    youLabel: string;
    assistantLabel: string;
    cancelledMessage: string;
  };
  upcomingPage: {
    badge: string;
    unavailableNoticeTitle: string;
    unavailableNoticeBody: string;
    plannedCapabilitiesTitle: string;
    dependenciesTitle: string;
    geminiDependencyLabel: string;
    transitDependencyLabel: string;
    personalizedContextLabel: string;
    personalizedContextReady: string;
    backHomeCta: string;
    customizePrefsCta: string;
    features: Record<
      Exclude<
        FeatureId,
        | 'home'
        | 'preferences'
        | 'aboutResponsibleAi'
        | 'visualNavigator'
        | 'aiAssistant'
        | 'journeyPlanner'
        | 'journeyRecovery'
      >,
      {
        title: string;
        subtitle: string;
        summary: string;
        plannedItems: string[];
      }
    >;
  };
  aboutPage: {
    title: string;
    subtitle: string;
    missionTitle: string;
    missionBody: string;
    audienceTitle: string;
    audienceItems: string[];
    principlesTitle: string;
    principles: Array<{ title: string; body: string }>;
    architectureTitle: string;
    architectureItems: Array<{ label: string; value: string }>;
  };
  common: {
    on: string;
    off: string;
    required: string;
    notRequired: string;
    available: string;
    pending: string;
  };
  audioPage: {
    title: string;
    subtitle: string;
    privacyNote: string;
    recordBtn: string;
    stopRecordBtn: string;
    uploadAudioBtn: string;
    removeAudioBtn: string;
    supportedFormatsHint: string;
    previewLabel: string;
    questionLabel: string;
    questionPlaceholder: string;
    analyzeBtn: string;
    analyzingBtn: string;
    micUnsupportedError: string;
    micDeniedError: string;
    micNotFoundError: string;
    processingError: string;
    noAudioError: string;
    cancelledMessage: string;
    clarityLabels: {
      clear: string;
      partially_unclear: string;
      unclear: string;
    };
    heardLanguageLabel: string;
    unclearWarningTitle: string;
    transcriptTitle: string;
    translationTitle: string;
    nextActionTitle: string;
    needsConfirmationTitle: string;
  };
  assistanceCardPage: {
    title: string;
    subtitle: string;
    privacyNote: string;
    selectNeedsTitle: string;
    needs: Record<AssistanceNeedId, string>;
    customNoteLabel: string;
    customNotePlaceholder: string;
    generateBtn: string;
    generatingBtn: string;
    emptySelectionError: string;
    fullscreenBtn: string;
    exitFullscreenBtn: string;
    copyBtn: string;
    copiedBtn: string;
    readAloudBtn: string;
    shareBtn: string;
    downloadBtn: string;
    printBtn: string;
    cardBannerLabel: string;
  };
  issueReportPage: {
    title: string;
    subtitle: string;
    draftOnlyNotice: string;
    categoryLabel: string;
    categories: Record<AccessibilityIssueCategoryId, string>;
    stationLabel: string;
    stationPlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    generateBtn: string;
    generatingBtn: string;
    noImageError: string;
    noStationError: string;
    draftBadge: string;
    observedTitle: string;
    impactTitle: string;
    summaryTitle: string;
    correctiveActionTitle: string;
    unconfirmedTitle: string;
    reviewConfirmLabel: string;
  };
  offlineCard: {
    title: string;
    staleNoticeBadge: string;
    savedAtLabel: string;
    accessibilityLabel: string;
    retryConnectionBtn: string;
    emptyTitle: string;
    emptyBody: string;
    aiOfflineDisabledNote: string;
    viewSavedJourneyCta: string;
  };
  lastMile: {
    title: string;
    honestyNote: string;
    openGoogleMapsBtn: string;
  };
  voiceSearch: {
    speakTripBtn: string;
    stopListeningBtn: string;
    speakOriginAria: string;
    speakDestinationAria: string;
    speakStationBtn: string;
    listeningPrompt: string;
    listeningSinglePrompt: string;
    heardPrefix: string;
    matchedTripMsg: string;
    matchedStationMsg: string;
    noMatchError: string;
    micDeniedError: string;
    unsupportedError: string;
  };
  cameraModal: {
    title: string;
    startingCamera: string;
    captureBtn: string;
    switchCameraBtn: string;
    useFileFallbackBtn: string;
    closeBtn: string;
    permissionDeniedError: string;
    noCameraError: string;
    unsupportedError: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    brand: {
      name: 'MetroMitra AI',
      subtitle: 'Simple Metro Helper',
      tagline: 'Easy metro help in English, Marathi & Hindi',
      phaseBadge: 'Pune Metro Helper',
      skipToMain: 'Skip to main content',
    },
    languages: {
      en: 'English',
      mr: 'मराठी',
      hi: 'हिन्दी',
    },
    nav: {
      primarySection: 'Main Helper',
      aiModulesSection: 'More Metro Tools',
      supportSection: 'Settings & Help',
      moreMenu: 'Menu',
      closeMenu: 'Close menu',
      home: 'Home',
      journeyPlanner: 'Find Train',
      visualNavigator: 'Read Sign Photo',
      announcementInterpreter: 'Listen to Audio',
      aiAssistant: 'Ask Helper',
      journeyRecovery: 'Lost / Missed Stop',
      smartAssistanceCard: 'Show Staff Card',
      issueReporting: 'Report Problem',
      preferences: 'My Comfort & Language',
      aboutResponsibleAi: 'Safety & Info',
      bottomHome: 'Home',
      bottomPlanner: 'Route',
      bottomVisual: 'Photo',
      bottomAssistant: 'Ask',
      bottomPreferences: 'Settings',
    },
    status: {
      ready: 'Ready',
      upcoming: 'Soon',
      online: 'Online',
      offline: 'No Internet',
      apiConnected: 'Connected',
      apiDisconnected: 'Disconnected',
      geminiReady: 'Helper Ready',
      geminiUnconfigured: 'Helper Setup Needed',
      transitUnpopulated: 'Map Loading',
      transitLoaded: 'Pune Metro Map Ready',
      checking: 'Checking…',
    },
    journeyStages: {
      pre_trip: 'Before starting trip',
      entering_station: 'Entering station',
      concourse: 'Near ticket counter',
      platform: 'Waiting on platform',
      on_train: 'Inside the train',
      interchange: 'Changing trains',
      exiting: 'Going out of station',
      disruption: 'Lost or need help',
    },
    home: {
      heroTitle: 'Where do you want to go?',
      heroDescription: 'Pick your start and end stations below, or tap a big button for photo or voice help.',
      listenWelcome: 'Listen to Guide',
      welcomeSpokenText:
        'Welcome to MetroMitra. Pick where you are and where you want to go, then tap Show My Route. Or tap Read Sign Photo to take a picture of any board at the station.',
      languageLabel: 'Choose Your Language',
      originLabel: 'From (Start Station)',
      originPlaceholder: 'Pick start station',
      destinationLabel: 'To (Where to Go)',
      destinationPlaceholder: 'Pick end station',
      swapStations: 'Swap',
      saveDraftAction: 'Save Trip',
      clearDraftAction: 'Clear',
      draftSavedMessage: 'Trip saved.',
      plannerNotice: 'Shows the train line, stops, and where to change trains.',
      journeySummaryTitle: 'Your Current Trip',
      journeySummaryEmpty: 'No trip chosen yet.',
      journeySummaryActive: 'Saved Trip',
      currentStationLabel: 'You are now at',
      openPlannerAction: 'Show My Route',
      openRecoveryAction: 'Missed Stop? Tap Here',
      primaryActionsTitle: 'More Easy Ways to Get Help',
      visualNavTitle: 'Read a Sign Photo',
      visualNavDesc: 'Take a photo of any station board or lift sign. We explain it in simple words.',
      visualNavCta: 'Take / Pick Photo',
      assistantTitle: 'Ask MetroMitra',
      assistantDesc: 'Ask any question about stations, lifts, or how to travel.',
      assistantCta: 'Ask a Question',
      preferencesSummaryTitle: 'Your Language & Comfort',
      editPreferencesCta: 'Change',
      activeProfileLabel: 'Traveller Type',
      activeAccessibilityLabel: 'Comfort Settings',
      noAccessibilityFlags: 'Standard display',
      featureAvailabilityTitle: 'What Works Now',
      featureAvailabilityDesc: 'Route finder, photo reader, question helper, and lost-stop help are ready.',
      connectivityTitle: 'Connection',
      networkLabel: 'Internet',
      backendHealthLabel: 'App Server',
      geminiServiceLabel: 'Smart Helper',
      transitDataLabel: 'Metro Map',
      responsibleAiTitle: 'Safe & Honest Help',
      responsibleAiSummary: 'We never guess train timings or lift status. Always check with station staff for live updates.',
      learnMoreCta: 'Read Rules',
    },
    profiles: {
      regular_commuter: {
        label: 'Daily Rider',
        description: 'Fast and simple everyday view.',
      },
      student: {
        label: 'Student',
        description: 'Quick routes for college and city travel.',
      },
      working_professional: {
        label: 'Office Commuter',
        description: 'Clear stations and train changes.',
      },
      senior_citizen: {
        label: 'Senior / Elder',
        description: 'Big letters, easy words, and lift help.',
      },
      first_time_traveller: {
        label: 'First Time on Metro',
        description: 'Extra-clear step-by-step help.',
      },
      tourist: {
        label: 'Visitor / Tourist',
        description: 'Easy help in English, Marathi, or Hindi.',
      },
      wheelchair_user: {
        label: 'Wheelchair User',
        description: 'Shows lift and ramp notes first, no stairs.',
      },
      custom: {
        label: 'My Own Choices',
        description: 'Pick each setting yourself.',
      },
    },
    preferenceFlags: {
      avoidStairs: {
        label: 'No Stairs (Use Lift)',
        description: 'Show lifts or ramps instead of stairs.',
      },
      preferStepFree: {
        label: 'Wheelchair / Flat Path',
        description: 'Remind me about lifts and level ways.',
      },
      minimizeWalking: {
        label: 'Less Walking',
        description: 'Keep walking advice short and easy.',
      },
      simplifiedInstructions: {
        label: 'Short Easy Words',
        description: 'Use very simple, short sentences.',
      },
      largeText: {
        label: 'Big Letters',
        description: 'Make all text larger and easier to read.',
      },
      voiceAssistance: {
        label: 'Speak Answers Out Loud',
        description: 'Help me listen instead of reading.',
      },
    },
    preferencesPage: {
      title: 'My Comfort & Language',
      subtitle: 'Pick your language, big letters, or lift help. Everything saves automatically.',
      voluntaryNoticeTitle: 'Private & Your Choice',
      voluntaryNoticeBody: 'Only pick what helps you. Everything stays on your own phone.',
      profileSectionTitle: '1. Who is travelling? (Tap one)',
      profileSectionDesc: 'Choose what fits you best, or pick each option below.',
      applyProfileDefaultsLabel: 'Auto-turn on helpful settings for my choice',
      accessibilitySectionTitle: '2. Make it easier to use',
      accessibilitySectionDesc: 'Turn ON anything you want.',
      languageSectionTitle: '3. Choose Your Language',
      languageSectionDesc: 'All screens and spoken help will use this language.',
      resetButton: 'Reset All',
      savedBanner: 'Saved!',
      resetBanner: 'Settings reset to normal.',
      lastUpdatedLabel: 'Last saved',
      neverUpdated: 'Using normal settings',
    },
    aiGuidance: {
      observedTitle: 'What is in the photo / message',
      noObservations: 'No photo added.',
      meaningTitle: 'Simple Answer',
      nextActionTitle: 'What to do now',
      noNextActions: 'No extra steps needed.',
      accessibilityTitle: 'Lift & Comfort Notes',
      noAccessibilityNotes: 'No special notes.',
      evidenceTitle: 'Where this info comes from',
      confirmationTitle: 'Please check at the station',
      noUnknowns: 'Everything looks clear.',
      clarificationTitle: 'Need a clearer photo or detail',
      staffConfirmationAlert: 'Please ask a metro guard or staff member to be 100% sure about lifts or train timings.',
      evidenceLabels: {
        VERIFIED: 'Official Map',
        OBSERVED: 'Seen in Photo',
        UNCONFIRMED: 'Ask Staff',
      },
      sourceRefPrefix: 'Source',
      playVoice: 'Listen',
      stopVoice: 'Stop Voice',
      voiceUnavailable: 'Voice is not installed on this phone for this language. Please read the text below.',
      metaModelLabel: 'Model',
      metaLatencyLabel: 'Time',
      metaTokensLabel: 'Tokens',
      downgradedNote: 'unconfirmed item(s) marked Ask Staff',
      traceTitle: 'How we checked this for you',
      tracePreferencesLabel: 'Your settings used',
      traceToolsLabel: 'Map checks done',
      traceNoTools: 'Answered directly.',
      traceUnknownsLabel: 'Things to confirm at station',
    },
    transit: {
      searchPlaceholder: 'Type station name…',
      searchInputPlaceholder: 'Search station (e.g. Vanaz, PCMC)…',
      noStationsMatch: 'No station found.',
      interchangeBadge: 'Change Train Here',
      nonOperationalBadge: 'Closed / Not Open Yet',
      stopsUnit: 'stops',
      interchangeAt: 'Change train at',
      sameStationBadge: 'You are already there',
      routeUnavailableTitle: 'Cannot Start or End Here',
      documentedAccessibilityTitle: 'Lift & Ramp Help',
      liveConfirmationWarning: 'Ask station staff if the lift is working right now.',
      limitationsTitle: 'Map Source & Note',
      dataSourceLabel: 'Official Site',
      verifiedOnLabel: 'Checked on',
      unpopulatedMetricsNote: 'Ticket prices and exact train arrival times are not shown here — please check the station board.',
      skippedNoticePrefix: 'Train does not stop at',
      showAllStops: 'Show all station stops',
      hideAllStops: 'Hide station stops',
      getOnLabel: 'Get ON here',
      getOffLabel: 'Get OFF here',
      listenRoute: 'Listen to Route',
      stopListen: 'Stop Voice',
      detailsToggle: 'Lift notes & official map source',
    },
    journeyPlannerPage: {
      title: 'Find Your Metro Train',
      subtitle: 'Pick where you are and where you want to go.',
      originLabel: 'From (Start Station)',
      destinationLabel: 'To (Where to Go)',
      swapBtn: 'Swap',
      calculateBtn: 'Show My Route',
      calculatingBtn: 'Finding route…',
      startJourneyBtn: 'Save This Trip',
      journeyStartedBanner: 'Trip saved! Look at the steps above as you travel.',
      currentStationSectionTitle: 'Update Where You Are Now',
      currentStationLabel: 'Which station are you at?',
      manualLocationNotice: 'We do not track your phone location. Pick your station yourself if you want.',
      preferenceSummaryTitle: 'Your comfort settings',
      recoveryLinkCta: 'Missed your stop? Get Help',
    },
    journeyRecoveryPage: {
      title: 'Lost or Missed Your Stop?',
      subtitle: 'Do not worry. Pick where you are now and we will show the way back.',
      scenarioLabel: '1. What happened?',
      scenarios: {
        missed_stop: {
          label: 'I missed my stop',
          description: 'My train went past my station.',
        },
        wrong_route: {
          label: 'Wrong train / wrong way',
          description: 'I got on the wrong metro line or direction.',
        },
        disruption: {
          label: 'Need easy help now',
          description: 'I am confused and need clear steps.',
        },
      },
      currentStationLabel: '2. Which station are you at right now?',
      destinationLabel: '3. Where do you want to go?',
      calculateRecoveryBtn: 'Show Me the Way Back',
      calculatingBtn: 'Finding way back…',
      applyRecoveryBtn: 'Save This New Trip',
      appliedBanner: 'New trip saved!',
      aiExplanationTitle: 'Easy Step-by-Step Help',
      aiUnavailablePrefix: 'Route is shown above. Extra voice/text tip unavailable',
      noRealTimeTrainNote: 'Look at the station boards or ask a guard before boarding the next train.',
    },
    visualNavigatorPage: {
      title: 'Read Any Station Sign',
      subtitle: 'Take a photo of a metro board, map, or lift sign. We will explain what it says.',
      privacyNote: 'Your photo is not saved after reading.',
      capturePhotoBtn: 'Take Photo (Camera)',
      uploadImageBtn: 'Pick Photo from Phone',
      replaceImageBtn: 'Take New Photo',
      removeImageBtn: 'Remove Photo',
      supportedFormatsHint: 'Tap a button above to choose a clear photo.',
      previewAlt: 'Your photo',
      compressedInfo: 'Photo ready',
      journeyStageLabel: 'Where are you? (Optional)',
      currentStationLabel: 'Station name (Optional)',
      currentStationPlaceholder: 'e.g., Shivaji Nagar',
      questionLabel: 'Ask a question (Optional)',
      questionPlaceholder: 'e.g., Where is the lift? Which side to go?',
      analyzeBtn: 'Read This Sign For Me',
      analyzingBtn: 'Reading photo…',
      cancelBtn: 'Stop',
      retryBtn: 'Try Again',
      followUpTitle: 'Ask another question about this photo',
      followUpPlaceholder: 'e.g., Tell me in shorter words',
      followUpBtn: 'Ask',
      unconfiguredNotice: 'Smart helper key is not set up on this computer yet.',
      noImageSelectedError: 'Please take or pick a photo first.',
      cancelledMessage: 'Stopped.',
    },
    assistantPage: {
      title: 'Ask MetroMitra',
      subtitle: 'Tap a ready question below or type your own question.',
      contextBannerTitle: 'Your settings',
      journeyStageLabel: 'Where are you?',
      currentStationLabel: 'Station name (Optional)',
      currentStationPlaceholder: 'e.g., District Court',
      attachImageBtn: 'Add Photo',
      removeAttachmentBtn: 'Remove',
      messageLabel: 'Write your question here',
      messagePlaceholder: 'e.g., How do I go from Vanaz to Swargate?',
      sendBtn: 'Ask',
      sendingBtn: 'Finding answer…',
      cancelBtn: 'Stop',
      retryBtn: 'Try Again',
      resetConversationBtn: 'Start New Chat',
      emptyStateTitle: 'Tap any question to start',
      emptyStateBody: 'You can also type in English, Marathi, or Hindi, or attach a station photo.',
      unconfiguredNotice: 'Smart helper key is not set up on this computer yet.',
      youLabel: 'You',
      assistantLabel: 'MetroMitra Helper',
      cancelledMessage: 'Stopped.',
    },
    upcomingPage: {
      badge: 'Coming Soon',
      unavailableNoticeTitle: 'Not Ready Yet',
      unavailableNoticeBody: 'This helper feature is coming soon. We never show fake answers.',
      plannedCapabilitiesTitle: 'What it will do soon',
      dependenciesTitle: 'Readiness',
      geminiDependencyLabel: 'Smart Helper',
      transitDependencyLabel: 'Metro Map',
      personalizedContextLabel: 'Your Comfort Settings',
      personalizedContextReady: 'Saved and ready',
      backHomeCta: 'Go to Home',
      customizePrefsCta: 'Change Settings',
      features: {
        announcementInterpreter: {
          title: 'Listen to Station Announcements',
          subtitle: 'Hear or read loud station announcements clearly in your language.',
          summary: 'Will turn noisy station loudspeaker announcements into clear text you can read or listen to.',
          plannedItems: [
            'Record station loudspeaker sound',
            'Show simple message in English, Marathi, or Hindi',
            'Highlight platform changes clearly',
          ],
        },
        smartAssistanceCard: {
          title: 'Show Staff Help Card',
          subtitle: 'A big card on your phone screen to show metro guards when you need help.',
          summary: 'Shows your destination and lift/wheelchair help request in big letters for station staff.',
          plannedItems: [
            'Big clear card in local languages',
            'Works even without internet once saved',
            'Shows only what you choose',
          ],
        },
        issueReporting: {
          title: 'Report Broken Lift or Sign',
          subtitle: 'Let others know if a lift is closed or a sign is missing.',
          summary: 'Helps passengers note down broken lifts, escalators, or blocked paths.',
          plannedItems: [
            'Pick broken lift, ramp, or sign problem',
            'Add an optional photo',
            'Simple tracking without fake ticket numbers',
          ],
        },
      },
    },
    aboutPage: {
      title: 'Safety & App Info',
      subtitle: 'MetroMitra AI — Easy, honest Pune Metro help for every passenger.',
      missionTitle: 'Why We Built This',
      missionBody:
        'MetroMitra helps anyone — daily riders, elders, students, tourists, and first-time travellers — use the Pune Metro easily in English, Marathi, or Hindi.',
      audienceTitle: 'Made For Everyone',
      audienceItems: [
        'First-time riders who feel unsure at big metro stations',
        'Elders and people who prefer big letters, voice help, and lifts',
        'Daily commuters, students, and visitors speaking Marathi, Hindi, or English',
        'Wheelchair users needing step-free station reminders',
      ],
      principlesTitle: 'Our Safety Promises',
      principles: [
        {
          title: 'No Fake Train Times or Guesses',
          body: 'Routes use official Pune Metro station lists. If a photo is blurry or live lift status is unknown, we tell you clearly to ask station staff.',
        },
        {
          title: 'Your Privacy Comes First',
          body: 'No login needed, no GPS tracking, and uploaded photos are deleted from memory right after reading.',
        },
        {
          title: 'You Control Your Settings',
          body: 'We never guess disability or personal details from photos. You choose only what helps you.',
        },
        {
          title: 'Works in Your Language',
          body: 'Use English, Marathi, or Hindi with a Listen button so anyone can hear instructions out loud.',
        },
      ],
      architectureTitle: 'Technical Summary (For Reviewers)',
      architectureItems: [
        { label: 'Frontend', value: 'React 19, Vite, TypeScript, Tailwind CSS, Browser SpeechSynthesis' },
        { label: 'Backend', value: 'Node.js, Express, TypeScript, Deterministic Dijkstra Route Engine' },
        { label: 'AI Engine', value: 'Google Gen AI SDK (@google/genai) + Native Function Calling + Evidence Validator' },
        { label: 'Transit Data', value: 'Verified Pune Metro Purple & Aqua Lines (punemetrorail.org)' },
      ],
    },
    common: {
      on: 'On',
      off: 'Off',
      required: 'Needed',
      notRequired: 'Not needed',
      available: 'Ready',
      pending: 'Soon',
    },
    audioPage: {
      title: 'Listen to Audio Announcement',
      subtitle: 'Record or upload a metro announcement to read it simply in your language.',
      privacyNote: 'Recordings stop automatically after 45 seconds and are never stored permanently.',
      recordBtn: 'Record Announcement',
      stopRecordBtn: 'Stop Recording',
      uploadAudioBtn: 'Upload Audio File',
      removeAudioBtn: 'Remove Audio',
      supportedFormatsHint: 'Supports WEBM, MP3, WAV, OGG, M4A, AAC, MP4 audio, or FLAC (max 4 MB).',
      previewLabel: 'Recorded or uploaded audio preview',
      questionLabel: 'Optional Question',
      questionPlaceholder: 'Example: Which platform should I wait on?',
      analyzeBtn: 'Understand Announcement',
      analyzingBtn: 'Listening...',
      micUnsupportedError: 'Microphone recording is unavailable in this browser. Please upload an audio file instead.',
      micDeniedError: 'Microphone permission was denied. Allow mic access or upload an audio file instead.',
      micNotFoundError: 'No microphone was found on this device. Please upload an audio file instead.',
      processingError: 'Could not read that audio clip. Please try recording again.',
      noAudioError: 'Record or upload an announcement audio clip first.',
      cancelledMessage: 'Audio analysis was cancelled.',
      clarityLabels: {
        clear: 'Clear Audio',
        partially_unclear: 'Partially Unclear — Confirm Details',
        unclear: 'Unclear Audio — Staff Check Needed',
      },
      heardLanguageLabel: 'Heard Language',
      unclearWarningTitle: 'Please Confirm With Station Staff',
      transcriptTitle: 'What Was Heard',
      translationTitle: 'Meaning In Your Language',
      nextActionTitle: 'What To Do Next',
      needsConfirmationTitle: 'Unclear or Unconfirmed Details',
    },
    assistanceCardPage: {
      title: 'Show Staff Help Card',
      subtitle: 'Create a large, easy-to-read card in English, Marathi, and Hindi to show station staff.',
      privacyNote: 'Only the help options you choose are written on your card. Nothing extra is added.',
      selectNeedsTitle: 'Tap what help you need:',
      needs: {
        finding_lift: 'Finding a lift (elevator)',
        avoid_stairs: 'Avoiding stairs',
        finding_platform: 'Finding my metro platform',
        ticket_instructions: 'Understanding ticket or gate steps',
        finding_staff: 'Finding station staff for help',
        accessible_navigation: 'Need step-free accessible way',
        language_barrier: 'Need help understanding Marathi / Hindi / English',
      },
      customNoteLabel: 'Extra Note (Optional)',
      customNotePlaceholder: 'Example: Going to Pune Railway Station platform',
      generateBtn: 'Make Help Card',
      generatingBtn: 'Making Card...',
      emptySelectionError: 'Please choose at least one help option or write a short note.',
      fullscreenBtn: 'Big Full Screen',
      exitFullscreenBtn: 'Close Full Screen',
      copyBtn: 'Copy Text',
      copiedBtn: 'Copied!',
      readAloudBtn: 'Read Aloud',
      shareBtn: 'Share',
      downloadBtn: 'Save Text',
      printBtn: 'Print Card',
      cardBannerLabel: 'Passenger Help Card',
    },
    issueReportPage: {
      title: 'Report Station Problem',
      subtitle: 'Take a photo of a blocked lift, ramp, or broken sign to prepare a draft report.',
      draftOnlyNotice: 'Draft stays on your device for review. MetroMitra never auto-submits or invents official ticket numbers.',
      categoryLabel: 'What problem did you see?',
      categories: {
        obstructed_passage: 'Blocked Walking Path',
        damaged_signage: 'Damaged or Missing Sign',
        accessibility_barrier: 'Accessibility Barrier',
        blocked_ramp: 'Blocked Wheelchair Ramp',
        unclear_passenger_info: 'Confusing Passenger Notice',
        other_infrastructure: 'Other Station Problem',
      },
      stationLabel: 'Confirm Station Name',
      stationPlaceholder: 'Select station',
      descriptionLabel: 'Short Note (Optional)',
      descriptionPlaceholder: 'Example: Construction barrier blocking ramp near Gate 2',
      generateBtn: 'Prepare Draft Report',
      generatingBtn: 'Preparing Draft...',
      noImageError: 'Please capture or upload a photo of the problem first.',
      noStationError: 'Please select and confirm the station name first.',
      draftBadge: 'Review Draft — Not Auto-Submitted',
      observedTitle: 'Seen In Photo',
      impactTitle: 'How It Affects Passengers',
      summaryTitle: 'Draft Summary',
      correctiveActionTitle: 'Suggested Inspection / Fix',
      unconfirmedTitle: 'Details Not Shown / Unconfirmed',
      reviewConfirmLabel: 'I have checked this draft and confirmed the station and visible details before copying or sharing.',
    },
    offlineCard: {
      title: 'Saved Offline Trip',
      staleNoticeBadge: 'Previously Saved Info',
      savedAtLabel: 'Saved on',
      accessibilityLabel: 'Saved Accessibility Notes',
      retryConnectionBtn: 'Retry Connection',
      emptyTitle: 'You are Offline',
      emptyBody: 'No saved route found yet. Plan a metro route when online to save it for offline viewing.',
      aiOfflineDisabledNote: 'Live Gemini AI cannot work offline. Previously saved routes remain visible.',
      viewSavedJourneyCta: 'Open Saved Offline Trip',
    },
    lastMile: {
      title: 'Directions Near Destination',
      honestyNote: 'Opens destination station on Google Maps. Local bus fares and walking times are not stored here.',
      openGoogleMapsBtn: 'Open in Google Maps',
    },
    voiceSearch: {
      speakTripBtn: 'Speak & Search',
      stopListeningBtn: 'Listening... Tap to Stop',
      speakOriginAria: 'Speak starting station',
      speakDestinationAria: 'Speak destination station',
      speakStationBtn: 'Speak',
      listeningPrompt: 'Speak both stations, e.g. "Vanaz to Swargate" or "PCMC to District Court"...',
      listeningSinglePrompt: 'Speak the station name clearly now...',
      heardPrefix: 'Heard',
      matchedTripMsg: 'Matched route',
      matchedStationMsg: 'Selected station',
      noMatchError: 'Could not match a Pune Metro station from what was heard. Please speak again or select from the list.',
      micDeniedError: 'Microphone permission denied. Allow mic access in browser settings or pick from the list.',
      unsupportedError: 'Instant voice search is unavailable in this browser. Try Chrome, Edge, or select from the list.',
    },
    cameraModal: {
      title: 'Camera Photo',
      startingCamera: 'Starting camera...',
      captureBtn: 'Click Photo',
      switchCameraBtn: 'Flip Camera',
      useFileFallbackBtn: 'Pick Photo File Instead',
      closeBtn: 'Close',
      permissionDeniedError: 'Camera permission was denied. Allow camera access or pick a photo file instead.',
      noCameraError: 'No camera was detected on this device. Please pick a photo file instead.',
      unsupportedError: 'Live camera preview is unavailable in this browser. Pick a photo file instead.',
    },
  },

  mr: {
    brand: {
      name: 'MetroMitra AI',
      subtitle: 'सोपा मेट्रो मदतनीस',
      tagline: 'मराठी, हिंदी आणि इंग्रजीमध्ये सोपी मेट्रो मदत',
      phaseBadge: 'पुणे मेट्रो मदत',
      skipToMain: 'मुख्य भागावर जा',
    },
    languages: {
      en: 'English',
      mr: 'मराठी',
      hi: 'हिन्दी',
    },
    nav: {
      primarySection: 'मुख्य मदत',
      aiModulesSection: 'अधिक मेट्रो साधने',
      supportSection: 'सेटिंग्ज व माहिती',
      moreMenu: 'मेनू',
      closeMenu: 'मेनू बंद करा',
      home: 'मुख्यपृष्ठ',
      journeyPlanner: 'मेट्रो शोधा',
      visualNavigator: 'फोटो पाटी वाचा',
      announcementInterpreter: 'घोषणा ऐका',
      aiAssistant: 'मदत विचारा',
      journeyRecovery: 'चुकलात? रस्ता शोधा',
      smartAssistanceCard: 'कर्मचारी मदत कार्ड',
      issueReporting: 'अडचण कळवा',
      preferences: 'माझी सोय व भाषा',
      aboutResponsibleAi: 'सुरक्षितता व माहिती',
      bottomHome: 'मुख्य',
      bottomPlanner: 'रस्ता',
      bottomVisual: 'फोटो',
      bottomAssistant: 'विचारा',
      bottomPreferences: 'सेटिंग्ज',
    },
    status: {
      ready: 'तयार',
      upcoming: 'लवकरच',
      online: 'ऑनलाइन',
      offline: 'इंटरनेट नाही',
      apiConnected: 'जोडलेले आहे',
      apiDisconnected: 'संपर्क नाही',
      geminiReady: 'मदतनीस तयार',
      geminiUnconfigured: 'मदतनीस सेटअप बाकी',
      transitUnpopulated: 'नकाशा प्रतीक्षेत',
      transitLoaded: 'पुणे मेट्रो नकाशा तयार',
      checking: 'तपासत आहे…',
    },
    journeyStages: {
      pre_trip: 'प्रवासापूर्वी',
      entering_station: 'स्थानकात जाताना',
      concourse: 'तिकीट खिडकीजवळ',
      platform: 'प्लॅटफॉर्मवर थांबलोय',
      on_train: 'मेट्रो गाडीत आहे',
      interchange: 'गाडी बदलताना',
      exiting: 'बाहेर पडताना',
      disruption: 'चुकलो आहे / मदत हवी',
    },
    home: {
      heroTitle: 'तुम्हाला कोठे जायचे आहे?',
      heroDescription: 'खालून सुरुवात आणि शेवटचे स्थानक निवडा, किंवा फोटो व बोलून मदतीसाठी मोठे बटण दाबा.',
      listenWelcome: 'ऐकून समजून घ्या',
      welcomeSpokenText:
        'मेट्रो मित्रमध्ये आपले स्वागत आहे. तुम्ही सध्या कोठे आहात आणि कोठे जायचे आहे ते निवडा, आणि माझा रस्ता दाखवा वर दाबा. किंवा स्थानकावरील पाटीचा फोटो काढून वाचण्यासाठी फोटो पाटी वाचा वर दाबा.',
      languageLabel: 'तुमची भाषा निवडा',
      originLabel: 'कुठून (सध्याचे स्थानक)',
      originPlaceholder: 'स्थानक निवडा',
      destinationLabel: 'कोठे जायचे (शेवटचे स्थानक)',
      destinationPlaceholder: 'स्थानक निवडा',
      swapStations: 'उलट करा',
      saveDraftAction: 'जतन करा',
      clearDraftAction: 'पुसा',
      draftSavedMessage: 'प्रवास जतन झाला.',
      plannerNotice: 'कोणती गाडी पकडायची आणि गाडी कोठे बदलायची ते सोप्या शब्दांत दाखवते.',
      journeySummaryTitle: 'तुमचा सध्याचा प्रवास',
      journeySummaryEmpty: 'अद्याप कोणताही प्रवास निवडलेला नाही.',
      journeySummaryActive: 'जतन केलेला प्रवास',
      currentStationLabel: 'तुम्ही सध्या येथे आहात',
      openPlannerAction: 'माझा रस्ता दाखवा',
      openRecoveryAction: 'थांबा चुकला? येथे दाबा',
      primaryActionsTitle: 'मदतीचे सोपे मार्ग',
      visualNavTitle: 'पाटीचा फोटो वाचा',
      visualNavDesc: 'स्थानकावरील पाटी, नकाशा किंवा लिफ्ट चिन्हाचा फोटो काढा. आम्ही सोप्या मराठीत समजावून सांगू.',
      visualNavCta: 'फोटो काढा / निवडा',
      assistantTitle: 'मदत विचारा',
      assistantDesc: 'स्थानक, लिफ्ट किंवा मेट्रो रस्त्याबद्दल काहीही विचारा.',
      assistantCta: 'प्रश्न विचारा',
      preferencesSummaryTitle: 'तुमची भाषा व सोय',
      editPreferencesCta: 'बदला',
      activeProfileLabel: 'प्रवासी प्रकार',
      activeAccessibilityLabel: 'तुमची सोय',
      noAccessibilityFlags: 'साधी मांडणी',
      featureAvailabilityTitle: 'सध्या काय सुरू आहे',
      featureAvailabilityDesc: 'रस्ता शोधक, फोटो वाचक, प्रश्न मदत आणि चुकल्यास मदत सुरू आहे.',
      connectivityTitle: 'जोडणी',
      networkLabel: 'इंटरनेट',
      backendHealthLabel: 'सर्व्हर',
      geminiServiceLabel: 'स्मार्ट मदतनीस',
      transitDataLabel: 'मेट्रो नकाशा',
      responsibleAiTitle: 'सुरक्षित आणि खरी मदत',
      responsibleAiSummary: 'आम्ही गाडीची वेळ किंवा लिफ्टबद्दल खोटा अंदाज देत नाही. थेट खात्रीसाठी स्थानक कर्मचाऱ्यांना विचारा.',
      learnMoreCta: 'नियम वाचा',
    },
    profiles: {
      regular_commuter: {
        label: 'रोजचा प्रवासी',
        description: 'रोजच्या प्रवासासाठी जलद आणि सोपे.',
      },
      student: {
        label: 'विद्यार्थी',
        description: 'कॉलेज आणि शहरातील प्रवासासाठी सोपा रस्ता.',
      },
      working_professional: {
        label: 'कामानिमित्त प्रवासी',
        description: 'स्पष्ट स्थानके आणि गाडी बदलण्याची माहिती.',
      },
      senior_citizen: {
        label: 'ज्येष्ठ / वडीलधारी',
        description: 'मोठी अक्षरे, सोपे शब्द आणि लिफ्टची मदत.',
      },
      first_time_traveller: {
        label: 'पहिल्यांदा प्रवास',
        description: 'अगदी पहिल्यांदा मेट्रो वापरणाऱ्यांसाठी सोपी मदत.',
      },
      tourist: {
        label: 'पाहुणे / पर्यटक',
        description: 'मराठी, हिंदी किंवा इंग्रजीमध्ये सोपे मार्गदर्शन.',
      },
      wheelchair_user: {
        label: 'व्हीलचेअर वापरणारे',
        description: 'पायऱ्या नको; फक्त लिफ्ट आणि रॅम्पची माहिती.',
      },
      custom: {
        label: 'माझी स्वतःची निवड',
        description: 'प्रत्येक सोय स्वतः निवडा.',
      },
    },
    preferenceFlags: {
      avoidStairs: {
        label: 'पायऱ्या नको (लिफ्ट हवी)',
        description: 'पायऱ्यांऐवजी लिफ्ट किंवा रॅम्पची आठवण द्या.',
      },
      preferStepFree: {
        label: 'व्हीलचेअर / सपाट रस्ता',
        description: 'लिफ्ट आणि अडथळा नसलेला रस्ता प्राधान्याने सांगा.',
      },
      minimizeWalking: {
        label: 'कमी चालणे',
        description: 'चालण्याचे अंतर कमी ठेवण्यासाठी मदत करा.',
      },
      simplifiedInstructions: {
        label: 'सोपे छोटे शब्द',
        description: 'अगदी लहान आणि सोप्या वाक्यांत उत्तर द्या.',
      },
      largeText: {
        label: 'मोठी अक्षरे',
        description: 'सर्व अक्षरे मोठी आणि स्पष्ट दिसावीत.',
      },
      voiceAssistance: {
        label: 'मोठ्याने वाचून दाखवा',
        description: 'वाचण्याऐवजी ऐकण्यासाठी मदत द्या.',
      },
    },
    preferencesPage: {
      title: 'माझी सोय व भाषा',
      subtitle: 'तुमची भाषा, मोठी अक्षरे किंवा लिफ्टची गरज निवडा. सर्व आपोआप जतन होते.',
      voluntaryNoticeTitle: 'तुमची पसंती व गोपनीयता',
      voluntaryNoticeBody: 'जे तुम्हाला सोयीचे वाटेल तेच निवडा. सर्व माहिती फक्त तुमच्या फोनवर राहते.',
      profileSectionTitle: '१. प्रवासी कोण आहे? (एक निवडा)',
      profileSectionDesc: 'तुमच्यासाठी योग्य पर्याय निवडा.',
      applyProfileDefaultsLabel: 'निवडीनुसार सोयीचे पर्याय आपोआप सुरू करा',
      accessibilitySectionTitle: '२. वापरणे आणखी सोपे करा',
      accessibilitySectionDesc: 'गरजेनुसार खालील बटणे सुरू करा.',
      languageSectionTitle: '३. तुमची भाषा निवडा',
      languageSectionDesc: 'सर्व स्क्रीन आणि आवाज या भाषेत येतील.',
      resetButton: 'मूळ स्थिती',
      savedBanner: 'जतन केले!',
      resetBanner: 'सेटिंग्ज मूळ स्थितीवर आल्या.',
      lastUpdatedLabel: 'शेवटचे जतन',
      neverUpdated: 'सामान्य सेटिंग्ज सुरू आहेत',
    },
    aiGuidance: {
      observedTitle: 'फोटोमध्ये / प्रश्नात काय दिसले',
      noObservations: 'फोटो जोडलेला नाही.',
      meaningTitle: 'सोप्या शब्दांत अर्थ',
      nextActionTitle: 'आता काय करायचे',
      noNextActions: 'वेगळे काही करण्याची गरज नाही.',
      accessibilityTitle: 'लिफ्ट आणि सोयीची माहिती',
      noAccessibilityNotes: 'विशेष सूचना नाहीत.',
      evidenceTitle: 'ही माहिती कोठून आली',
      confirmationTitle: 'स्थानकावर याची खात्री करा',
      noUnknowns: 'सर्व माहिती स्पष्ट आहे.',
      clarificationTitle: 'कृपया आणखी स्पष्ट फोटो किंवा माहिती द्या',
      staffConfirmationAlert: 'लिफ्ट सुरू आहे का किंवा पुढची गाडी कधी आहे हे कृपया स्थानक कर्मचाऱ्यांना नक्की विचारा.',
      evidenceLabels: {
        VERIFIED: 'अधिकृत नकाशा',
        OBSERVED: 'फोटोत पाहिले',
        UNCONFIRMED: 'कर्मचाऱ्यांना विचारा',
      },
      sourceRefPrefix: 'स्रोत',
      playVoice: 'ऐका',
      stopVoice: 'बंद करा',
      voiceUnavailable: 'या फोनवर या भाषेचा आवाज उपलब्ध नाही. कृपया खालील मजकूर वाचा.',
      metaModelLabel: 'मॉडेल',
      metaLatencyLabel: 'वेळ',
      metaTokensLabel: 'टोकन',
      downgradedNote: 'अपुष्ट माहिती तपासण्यासाठी ठेवण्यात आली',
      traceTitle: 'हे उत्तर कसे तयार झाले',
      tracePreferencesLabel: 'वापरलेली सेटिंग्ज',
      traceToolsLabel: 'तपासलेली माहिती',
      traceNoTools: 'थेट उत्तर दिले.',
      traceUnknownsLabel: 'स्थानकावर विचारण्याची माहिती',
    },
    transit: {
      searchPlaceholder: 'नाव टाइप करून शोधा…',
      searchInputPlaceholder: 'स्थानक शोधा (उदा. वनाझ, स्वारगेट)…',
      noStationsMatch: 'कोणतेही स्थानक सापडले नाही.',
      interchangeBadge: 'येथे गाडी बदला',
      nonOperationalBadge: 'सध्या बंद आहे',
      stopsUnit: 'स्थानके',
      interchangeAt: 'येथे गाडी बदला',
      sameStationBadge: 'तुम्ही त्याच स्थानकावर आहात',
      routeUnavailableTitle: 'येथून प्रवास सुरू करता येत नाही',
      documentedAccessibilityTitle: 'लिफ्ट व रॅम्प माहिती',
      liveConfirmationWarning: 'लिफ्ट सध्या सुरू आहे की नाही हे स्थानकावरील कर्मचाऱ्यांना विचारा.',
      limitationsTitle: 'नकाशा माहिती व मर्यादा',
      dataSourceLabel: 'अधिकृत वेबसाइट',
      verifiedOnLabel: 'तपासणी दिनांक',
      unpopulatedMetricsNote: 'तिकिटाचे दर आणि गाडीची नेमकी वेळ येथे दाखवलेली नाही — कृपया स्थानक फलकावर पहा.',
      skippedNoticePrefix: 'या स्थानकावर गाडी थांबत नाही',
      showAllStops: 'सर्व स्थानकांची नावे पहा',
      hideAllStops: 'नावे लपवा',
      getOnLabel: 'येथे गाडीत बसा',
      getOffLabel: 'येथे उतरा',
      listenRoute: 'रस्ता ऐका',
      stopListen: 'आवाज बंद करा',
      detailsToggle: 'लिफ्ट माहिती व नकाशा स्रोत',
    },
    journeyPlannerPage: {
      title: 'मेट्रो रस्ता शोधा',
      subtitle: 'तुम्ही कोठे आहात आणि कोठे जायचे आहे ते निवडा.',
      originLabel: 'कुठून (सुरुवातीचे स्थानक)',
      destinationLabel: 'कोठे जायचे (शेवटचे स्थानक)',
      swapBtn: 'उलट करा',
      calculateBtn: 'माझा रस्ता दाखवा',
      calculatingBtn: 'रस्ता शोधत आहे…',
      startJourneyBtn: 'हा प्रवास जतन करा',
      journeyStartedBanner: 'प्रवास जतन झाला! वर दाखवल्याप्रमाणे प्रवास करा.',
      currentStationSectionTitle: 'तुम्ही सध्या कोठे आहात ते नोंदवा',
      currentStationLabel: 'तुम्ही सध्या कोणत्या स्थानकावर आहात?',
      manualLocationNotice: 'आम्ही तुमचे फोन लोकेशन घेत नाही. गरज असल्यास स्वतः स्थानक निवडा.',
      preferenceSummaryTitle: 'तुमची सोय',
      recoveryLinkCta: 'थांबा चुकला का? मदत घ्या',
    },
    journeyRecoveryPage: {
      title: 'थांबा चुकला किंवा रस्ता चुकला?',
      subtitle: 'काळजी करू नका. तुम्ही आता कोठे आहात ते निवडा, आम्ही परत जाण्याचा रस्ता दाखवतो.',
      scenarioLabel: '१. काय झाले?',
      scenarios: {
        missed_stop: {
          label: 'माझा थांबा पुढे गेला',
          description: 'मी उतरायचे स्थानक चुकले.',
        },
        wrong_route: {
          label: 'चुकीची गाडी पकडली',
          description: 'मी भलत्या दिशेच्या किंवा लाइनच्या गाडीत बसलो.',
        },
        disruption: {
          label: 'आता सोपी मदत हवी',
          description: 'मला पुढे कसे जायचे ते समजत नाहीये.',
        },
      },
      currentStationLabel: '२. तुम्ही सध्या कोणत्या स्थानकावर आहात?',
      destinationLabel: '३. तुम्हाला शेवटी कोठे जायचे आहे?',
      calculateRecoveryBtn: 'परत जाण्याचा रस्ता दाखवा',
      calculatingBtn: 'रस्ता शोधत आहे…',
      applyRecoveryBtn: 'हा नवीन प्रवास जतन करा',
      appliedBanner: 'नवीन प्रवास जतन झाला!',
      aiExplanationTitle: 'सोप्या शब्दांत मदत',
      aiUnavailablePrefix: 'वर रस्ता दाखवला आहे. अतिरिक्त संदेश उपलब्ध नाही',
      noRealTimeTrainNote: 'गाडीत बसण्यापूर्वी प्लॅटफॉर्मची पाटी पहा किंवा कर्मचाऱ्यांना विचारा.',
    },
    visualNavigatorPage: {
      title: 'पाटीचा फोटो वाचा',
      subtitle: 'स्थानकावरील पाटी, नकाशा किंवा लिफ्ट चिन्हाचा फोटो काढा. आम्ही सोप्या मराठीत अर्थ सांगू.',
      privacyNote: 'वाचून झाल्यावर तुमचा फोटो साठवला जात नाही.',
      capturePhotoBtn: 'फोटो काढा (कॅमेरा)',
      uploadImageBtn: 'फोनमधून फोटो निवडा',
      replaceImageBtn: 'दुसरा फोटो काढा',
      removeImageBtn: 'फोटो काढा',
      supportedFormatsHint: 'वरील बटण दाबून स्पष्ट फोटो निवडा.',
      previewAlt: 'तुमचा फोटो',
      compressedInfo: 'फोटो तयार आहे',
      journeyStageLabel: 'तुम्ही कोठे आहात? (ऐच्छिक)',
      currentStationLabel: 'स्थानकाचे नाव (ऐच्छिक)',
      currentStationPlaceholder: 'उदा. शिवाजीनगर',
      questionLabel: 'प्रश्न विचारा (ऐच्छिक)',
      questionPlaceholder: 'उदा. लिफ्ट कोणत्या बाजूला आहे?',
      analyzeBtn: 'मला ही पाटी समजावून सांगा',
      analyzingBtn: 'फोटो वाचत आहे…',
      cancelBtn: 'थांबवा',
      retryBtn: 'पुन्हा प्रयत्न करा',
      followUpTitle: 'या फोटोबद्दल आणखी विचारा',
      followUpPlaceholder: 'उदा. आणखी सोप्या शब्दांत सांगा',
      followUpBtn: 'विचारा',
      unconfiguredNotice: 'या संगणकावर स्मार्ट मदतनीस की अद्याप सेट केलेली नाही.',
      noImageSelectedError: 'कृपया आधी फोटो काढा किंवा निवडा.',
      cancelledMessage: 'थांबवले.',
    },
    assistantPage: {
      title: 'MetroMitra ला विचारा',
      subtitle: 'खालील तयार प्रश्नावर दाबा किंवा तुमचा प्रश्न लिहा.',
      contextBannerTitle: 'तुमची सेटिंग्ज',
      journeyStageLabel: 'तुम्ही कोठे आहात?',
      currentStationLabel: 'स्थानकाचे नाव (ऐच्छिक)',
      currentStationPlaceholder: 'उदा. जिल्हा न्यायालय',
      attachImageBtn: 'फोटो जोडा',
      removeAttachmentBtn: 'काढा',
      messageLabel: 'तुमचा प्रश्न येथे लिहा',
      messagePlaceholder: 'उदा. वनाझ ते स्वारगेट कसे जायचे?',
      sendBtn: 'विचारा',
      sendingBtn: 'उत्तर शोधत आहे…',
      cancelBtn: 'थांबवा',
      retryBtn: 'पुन्हा प्रयत्न करा',
      resetConversationBtn: 'नवीन संवाद सुरू करा',
      emptyStateTitle: 'सुरू करण्यासाठी एका प्रश्नावर दाबा',
      emptyStateBody: 'तुम्ही मराठी, हिंदी किंवा इंग्रजीमध्ये लिहू शकता किंवा स्थानकाचा फोटो जोडू शकता.',
      unconfiguredNotice: 'या संगणकावर स्मार्ट मदतनीस की अद्याप सेट केलेली नाही.',
      youLabel: 'तुम्ही',
      assistantLabel: 'MetroMitra मदतनीस',
      cancelledMessage: 'थांबवले.',
    },
    upcomingPage: {
      badge: 'लवकरच येत आहे',
      unavailableNoticeTitle: 'अद्याप सुरू झालेले नाही',
      unavailableNoticeBody: 'ही सुविधा लवकरच सुरू होईल. आम्ही कोणतेही खोटे उत्तर दाखवत नाही.',
      plannedCapabilitiesTitle: 'लवकरच काय मिळेल',
      dependenciesTitle: 'सज्जता',
      geminiDependencyLabel: 'स्मार्ट मदतनीस',
      transitDependencyLabel: 'मेट्रो नकाशा',
      personalizedContextLabel: 'तुमची सोय',
      personalizedContextReady: 'जतन आणि तयार',
      backHomeCta: 'मुख्यपृष्ठावर जा',
      customizePrefsCta: 'सेटिंग्ज बदला',
      features: {
        announcementInterpreter: {
          title: 'स्थानक घोषणा ऐका व वाचा',
          subtitle: 'स्थानकावरील माईकच्या घोषणा तुमच्या भाषेत स्पष्ट वाचा.',
          summary: 'स्थानकावरील आवाजातील घोषणा सोप्या वाचनीय शब्दांत दाखवेल.',
          plannedItems: [
            'स्थानकावरील घोषणा रेकॉर्ड करणे',
            'मराठी, हिंदी किंवा इंग्रजीमध्ये सोपा अर्थ',
            'प्लॅटफॉर्म बदलल्यास स्पष्ट सूचना',
          ],
        },
        smartAssistanceCard: {
          title: 'कर्मचारी मदत कार्ड',
          subtitle: 'स्थानक कर्मचाऱ्यांना दाखवण्यासाठी मोठ्या अक्षरांचे मदत कार्ड.',
          summary: 'तुम्हाला कोठे जायचे आणि लिफ्टची मदत हवी हे स्पष्टपणे दाखवते.',
          plannedItems: [
            'स्थानिक भाषांमध्ये मोठे दृश्य कार्ड',
            'इंटरनेट नसतानाही दाखवता येईल',
            'फक्त तुम्ही निवडलेली माहितीच दिसेल',
          ],
        },
        issueReporting: {
          title: 'बंद लिफ्ट किंवा पाटीची तक्रार',
          subtitle: 'लिफ्ट बंद असल्यास किंवा पाटी नसल्यास नोंदवा.',
          summary: 'बंद लिफ्ट किंवा अडथळ्यांची माहिती नोंदवण्यास मदत करेल.',
          plannedItems: [
            'लिफ्ट, रॅम्प किंवा पाटीची अडचण निवडा',
            'फोटो जोडता येईल',
            'खोट्या तक्रार क्रमांकाशिवाय स्पष्ट नोंद',
          ],
        },
      },
    },
    aboutPage: {
      title: 'सुरक्षितता व अ‍ॅप माहिती',
      subtitle: 'MetroMitra AI — प्रत्येक प्रवाशासाठी सोपी व खरी पुणे मेट्रो मदत.',
      missionTitle: 'हे अ‍ॅप का बनवले',
      missionBody:
        'पहिल्यांदा मेट्रो वापरणारे, वडीलधारी मंडळी, विद्यार्थी आणि पाहुणे — कोणालाही मराठी, हिंदी किंवा इंग्रजीमध्ये सहज प्रवास करता यावा म्हणून हे अ‍ॅप बनवले आहे.',
      audienceTitle: 'सर्वांसाठी उपयुक्त',
      audienceItems: [
        'नवीन प्रवासी ज्यांना मोठ्या स्थानकावर दिशा समजणे कठीण जाते',
        'वडीलधारी मंडळी ज्यांना मोठी अक्षरे, आवाज व लिफ्ट हवी असते',
        'मराठी, हिंदी किंवा इंग्रजी बोलणारे विद्यार्थी व रोजचे प्रवासी',
        'व्हीलचेअर वापरणारे प्रवासी ज्यांना पायऱ्यांशिवाय रस्ता हवा असतो',
      ],
      principlesTitle: 'आमची सुरक्षिततेची हमी',
      principles: [
        {
          title: 'खोटे वेळापत्रक किंवा अंदाज नाही',
          body: 'रस्ते अधिकृत पुणे मेट्रो यादीवर आधारित आहेत. फोटो अंधुक असल्यास किंवा लिफ्टची स्थिती माहित नसल्यास आम्ही कर्मचाऱ्यांना विचारण्यास सांगतो.',
        },
        {
          title: 'तुमची गोपनीयता सुरक्षित',
          body: 'लॉगिनची गरज नाही, GPS ट्रॅकिंग नाही आणि फोटो वाचल्यावर जतन केले जात नाहीत.',
        },
        {
          title: 'तुमची निवड तुमच्या हातात',
          body: 'आम्ही फोटोवरून कधीही कोणाच्याही अडचणीचा अंदाज लावत नाही.',
        },
        {
          title: 'तुमच्या भाषेत आवाज मदत',
          body: 'मराठी, हिंदी आणि इंग्रजीमध्ये ऐका बटणामुळे वाचता न येणाऱ्यांनाही मदत होते.',
        },
      ],
      architectureTitle: 'तांत्रिक माहिती (परीक्षकांसाठी)',
      architectureItems: [
        { label: 'फ्रंटएंड', value: 'React 19, Vite, TypeScript, Tailwind CSS, Browser SpeechSynthesis' },
        { label: 'बॅकएंड', value: 'Node.js, Express, TypeScript, Deterministic Dijkstra Route Engine' },
        { label: 'AI प्रणाली', value: 'Google Gen AI SDK (@google/genai) + Native Function Calling + Evidence Validator' },
        { label: 'मेट्रो डेटा', value: 'पुणे मेट्रो पर्पल व अ‍ॅक्वा लाइन (punemetrorail.org)' },
      ],
    },
    common: {
      on: 'सुरू',
      off: 'बंद',
      required: 'आवश्यक',
      notRequired: 'गरज नाही',
      available: 'तयार',
      pending: 'लवकरच',
    },
    audioPage: {
      title: 'मेट्रो घोषणा ऐका आणि समजून घ्या',
      subtitle: 'स्टेशनवरील घोषणा रेकॉर्ड करा किंवा ऑडिओ निवडा आणि तुमच्या भाषेत अर्थ पहा.',
      privacyNote: 'रेकॉर्डिंग ४५ सेकंदांत आपोआप थांबते आणि कायमचे जतन केले जात नाही.',
      recordBtn: 'घोषणा रेकॉर्ड करा',
      stopRecordBtn: 'रेकॉर्डिंग थांबवा',
      uploadAudioBtn: 'ऑडिओ फाइल निवडा',
      removeAudioBtn: 'ऑडिओ काढा',
      supportedFormatsHint: 'WEBM, MP3, WAV, OGG, M4A, AAC, MP4 किंवा FLAC (कमाल 4 MB).',
      previewLabel: 'निवडलेला किंवा रेकॉर्ड केलेला ऑडिओ',
      questionLabel: 'प्रश्न (ऐच्छिक)',
      questionPlaceholder: 'उदा. कोणत्या प्लॅटफॉर्मवर थांबावे?',
      analyzeBtn: 'घोषणा समजून घ्या',
      analyzingBtn: 'ऐकत आहे...',
      micUnsupportedError: 'या ब्राउझरमध्ये मायक्रोफोन रेकॉर्डिंग उपलब्ध नाही. कृपया ऑडिओ फाइल निवडा.',
      micDeniedError: 'मायक्रोफोन परवानगी नाकारली आहे. परवानगी द्या किंवा ऑडिओ फाइल अपलोड करा.',
      micNotFoundError: 'मायक्रोफोन सापडला नाही. कृपया ऑडिओ फाइल निवडा.',
      processingError: 'हा ऑडिओ वाचता आला नाही. कृपया पुन्हा प्रयत्न करा.',
      noAudioError: 'कृपया आधी घोषणा रेकॉर्ड करा किंवा ऑडिओ फाइल निवडा.',
      cancelledMessage: 'ऑडिओ तपासणी रद्द केली आहे.',
      clarityLabels: {
        clear: 'स्पष्ट आवाज',
        partially_unclear: 'अर्धवट अस्पष्ट — खात्री करा',
        unclear: 'अस्पष्ट आवाज — कर्मचाऱ्यांना विचारा',
      },
      heardLanguageLabel: 'ऐकलेली भाषा',
      unclearWarningTitle: 'कृपया स्टेशन कर्मचाऱ्यांकडून खात्री करा',
      transcriptTitle: 'काय ऐकू आले',
      translationTitle: 'तुमच्या भाषेत अर्थ',
      nextActionTitle: 'पुढे काय करावे',
      needsConfirmationTitle: 'अस्पष्ट किंवा खात्री न झालेली माहिती',
    },
    assistanceCardPage: {
      title: 'कर्मचाऱ्यांना दाखवायचे मदत कार्ड',
      subtitle: 'मेट्रो कर्मचाऱ्यांना दाखवण्यासाठी मराठी, हिंदी आणि इंग्रजीमध्ये मोठे कार्ड तयार करा.',
      privacyNote: 'तुम्ही निवडलेले मुद्देच कार्डवर लिहिले जातात. कोणतीही अतिरिक्त माहिती जोडली जात नाही.',
      selectNeedsTitle: 'तुम्हाला कोणती मदत हवी आहे ते निवडा:',
      needs: {
        finding_lift: 'लिफ्ट (एलिव्हेटर) शोधायची आहे',
        avoid_stairs: 'पायऱ्या टाळायच्या आहेत',
        finding_platform: 'योग्य प्लॅटफॉर्म शोधायचा आहे',
        ticket_instructions: 'तिकीट किंवा गेटची माहिती समजून घ्यायची आहे',
        finding_staff: 'मदतीसाठी कर्मचारी शोधायचे आहेत',
        accessible_navigation: 'अडथळ्यांशिवाय सोपा रस्ता हवा आहे',
        language_barrier: 'मराठी / हिंदी / इंग्रजी भाषेची मदत हवी आहे',
      },
      customNoteLabel: 'अधिक माहिती (ऐच्छिक)',
      customNotePlaceholder: 'उदा. पुणे रेल्वे स्टेशन प्लॅटफॉर्मकडे जायचे आहे',
      generateBtn: 'मदत कार्ड तयार करा',
      generatingBtn: 'कार्ड तयार होत आहे...',
      emptySelectionError: 'कृपया किमान एक मदत पर्याय निवडा किंवा थोडक्यात लिहा.',
      fullscreenBtn: 'पूर्ण स्क्रीनवर पहा',
      exitFullscreenBtn: 'पूर्ण स्क्रीन बंद करा',
      copyBtn: 'मजकूर कॉपी करा',
      copiedBtn: 'कॉपी झाले!',
      readAloudBtn: 'मोठ्याने वाचा',
      shareBtn: 'शेअर करा',
      downloadBtn: 'टेक्स्ट सेव्ह करा',
      printBtn: 'प्रिंट करा',
      cardBannerLabel: 'प्रवासी मदत कार्ड',
    },
    issueReportPage: {
      title: 'स्टेशनवरील अडचण नोंदवा',
      subtitle: 'अडलेला रस्ता, तुटलेला फलक किंवा बंद रॅम्पचा फोटो काढून मसुदा तयार करा.',
      draftOnlyNotice: 'हा मसुदा फक्त तुमच्या पाहण्यासाठी आहे. अधिकृत तक्रार क्रमांक आपोआप तयार केला जात नाही.',
      categoryLabel: 'कोणती अडचण दिसली?',
      categories: {
        obstructed_passage: 'रस्त्यात अडथळा',
        damaged_signage: 'तुटलेला किंवा नसलेला फलक',
        accessibility_barrier: 'प्रवासात अडथळा',
        blocked_ramp: 'रॅम्प बंद आहे',
        unclear_passenger_info: 'गोंधळणारी सूचना',
        other_infrastructure: 'इतर स्टेशन समस्या',
      },
      stationLabel: 'स्थानक निश्चित करा',
      stationPlaceholder: 'स्थानक निवडा',
      descriptionLabel: 'थोडक्यात माहिती (ऐच्छिक)',
      descriptionPlaceholder: 'उदा. गेट २ जवळ रॅम्पसमोर सामान ठेवले आहे',
      generateBtn: 'तक्रार मसुदा तयार करा',
      generatingBtn: 'मसुदा तयार होत आहे...',
      noImageError: 'कृपया आधी फोटो काढा किंवा अपलोड करा.',
      noStationError: 'कृपया आधी स्थानक निवडा.',
      draftBadge: 'मसुदा — आपोआप पाठवला जाणार नाही',
      observedTitle: 'फोटोत दिसलेले',
      impactTitle: 'प्रवाशांवर होणारा परिणाम',
      summaryTitle: 'मसुदा सारांश',
      correctiveActionTitle: 'सुचवलेली तपासणी / उपाय',
      unconfirmedTitle: 'न दिसलेली / खात्री नसलेली माहिती',
      reviewConfirmLabel: 'कॉपी किंवा शेअर करण्यापूर्वी मी हा मसुदा, स्थानक आणि फोटोतील माहिती तपासली आहे.',
    },
    offlineCard: {
      title: 'ऑफलाइन सेव्ह केलेला प्रवास',
      staleNoticeBadge: 'पूर्वी सेव्ह केलेली माहिती',
      savedAtLabel: 'सेव्ह वेळ',
      accessibilityLabel: 'सेव्ह केलेल्या सुविधा टिपा',
      retryConnectionBtn: 'पुन्हा कनेक्ट करा',
      emptyTitle: 'इंटरनेट बंद आहे',
      emptyBody: 'अजून कोणताही प्रवास सेव्ह केलेला नाही. इंटरनेट असताना मार्ग शोधल्यास तो ऑफलाइन दिसेल.',
      aiOfflineDisabledNote: 'इंटरनेटशिवाय Gemini AI वापरता येत नाही. पूर्वी सेव्ह केलेला मार्ग उपलब्ध आहे.',
      viewSavedJourneyCta: 'सेव्ह केलेला ऑफलाइन प्रवास पहा',
    },
    lastMile: {
      title: 'उतरल्यानंतर पुढील रस्ता',
      honestyNote: 'उतरण्याचे स्थानक Google Maps मध्ये उघडेल. बस किंवा चालण्याचे भाडे/वेळ येथे साठवलेले नाहीत.',
      openGoogleMapsBtn: 'Google Maps मध्ये उघडा',
    },
    voiceSearch: {
      speakTripBtn: 'बोलून शोधा',
      stopListeningBtn: 'ऐकत आहे... थांबवा',
      speakOriginAria: 'सुरुवातीचे स्थानक बोला',
      speakDestinationAria: 'शेवटचे स्थानक बोला',
      speakStationBtn: 'बोला',
      listeningPrompt: 'दोन्ही स्थानके बोला, उदा. "वनाझ ते स्वारगेट" किंवा "पिंपरी ते शिवाजीनगर"...',
      listeningSinglePrompt: 'स्थानकाचे नाव स्पष्ट बोला...',
      heardPrefix: 'ऐकले',
      matchedTripMsg: 'सापडलेला प्रवास',
      matchedStationMsg: 'निवडलेले स्थानक',
      noMatchError: 'बोललेल्यातून पुणे मेट्रो स्थानक ओळखता आले नाही. कृपया पुन्हा बोला किंवा यादीतून निवडा.',
      micDeniedError: 'मायक्रोफोन परवानगी नाकारली आहे. ब्राउझर सेटिंग्जमध्ये परवानगी द्या किंवा यादीतून निवडा.',
      unsupportedError: 'या ब्राउझरमध्ये व्हॉइस सर्च उपलब्ध नाही. कृपया Chrome, Edge वापरा किंवा यादीतून निवडा.',
    },
    cameraModal: {
      title: 'कॅमेरा फोटो',
      startingCamera: 'कॅमेरा सुरू होत आहे...',
      captureBtn: 'फोटो काढा',
      switchCameraBtn: 'कॅमेरा बदला',
      useFileFallbackBtn: 'फोनमधून फोटो निवडा',
      closeBtn: 'बंद करा',
      permissionDeniedError: 'कॅमेरा परवानगी नाकारली आहे. कृपया परवानगी द्या किंवा फोनमधून फोटो निवडा.',
      noCameraError: 'या डिव्हाइसवर कॅमेरा सापडला नाही. कृपया फोनमधून फोटो निवडा.',
      unsupportedError: 'या ब्राउझरमध्ये थेट कॅमेरा उपलब्ध नाही. कृपया फोनमधून फोटो निवडा.',
    },
  },

  hi: {
    brand: {
      name: 'MetroMitra AI',
      subtitle: 'आसान मेट्रो मददगार',
      tagline: 'हिन्दी, मराठी और अंग्रेज़ी में आसान मेट्रो मदद',
      phaseBadge: 'पुणे मेट्रो मदद',
      skipToMain: 'मुख्य भाग पर जाएं',
    },
    languages: {
      en: 'English',
      mr: 'मराठी',
      hi: 'हिन्दी',
    },
    nav: {
      primarySection: 'मुख्य मदद',
      aiModulesSection: 'और मेट्रो सुविधाएं',
      supportSection: 'सेटिंग्स और जानकारी',
      moreMenu: 'मेनू',
      closeMenu: 'मेनू बंद करें',
      home: 'होम',
      journeyPlanner: 'मेट्रो खोजें',
      visualNavigator: 'फोटो बोर्ड पढ़ें',
      announcementInterpreter: 'घोषणा सुनें',
      aiAssistant: 'मदद पूछें',
      journeyRecovery: 'स्टेशन छूटा? मदद',
      smartAssistanceCard: 'स्टाफ मदद कार्ड',
      issueReporting: 'समस्या बताएं',
      preferences: 'मेरी सुविधा और भाषा',
      aboutResponsibleAi: 'सुरक्षा और जानकारी',
      bottomHome: 'होम',
      bottomPlanner: 'रास्ता',
      bottomVisual: 'फोटो',
      bottomAssistant: 'पूछें',
      bottomPreferences: 'सेटिंग्स',
    },
    status: {
      ready: 'तैयार',
      upcoming: 'जल्द',
      online: 'ऑनलाइन',
      offline: 'इंटरनेट नहीं',
      apiConnected: 'जुड़ा हुआ है',
      apiDisconnected: 'संपर्क नहीं',
      geminiReady: 'मददगार तैयार',
      geminiUnconfigured: 'मददगार सेटअप बाकी',
      transitUnpopulated: 'नक्शा प्रतीक्षित',
      transitLoaded: 'पुणे मेट्रो नक्शा तैयार',
      checking: 'जाँच हो रही है…',
    },
    journeyStages: {
      pre_trip: 'सफर से पहले',
      entering_station: 'स्टेशन में जाते समय',
      concourse: 'टिकट काउंटर के पास',
      platform: 'प्लेटफ़ॉर्म पर इंतज़ार',
      on_train: 'ट्रेन के अंदर',
      interchange: 'ट्रेन बदलते समय',
      exiting: 'बाहर निकलते समय',
      disruption: 'भटक गए / मदद चाहिए',
    },
    home: {
      heroTitle: 'आपको कहाँ जाना है?',
      heroDescription: 'नीचे अपना शुरू और आखिरी स्टेशन चुनें, या फोटो व बोलकर मदद के लिए बड़ा बटन दबाएं।',
      listenWelcome: 'सुनकर समझें',
      welcomeSpokenText:
        'मेट्रो मित्र में आपका स्वागत है। आप अभी कहाँ हैं और कहाँ जाना चाहते हैं वह चुनें, और मेरा रास्ता दिखाएं पर दबाएं। या स्टेशन के बोर्ड का फोटो पढ़ने के लिए फोटो बोर्ड पढ़ें दबाएं।',
      languageLabel: 'अपनी भाषा चुनें',
      originLabel: 'कहाँ से (शुरुआती स्टेशन)',
      originPlaceholder: 'स्टेशन चुनें',
      destinationLabel: 'कहाँ जाना है (आखिरी स्टेशन)',
      destinationPlaceholder: 'स्टेशन चुनें',
      swapStations: 'बदलें',
      saveDraftAction: 'सहेजें',
      clearDraftAction: 'हटाएं',
      draftSavedMessage: 'यात्रा सहेजी गई।',
      plannerNotice: 'यह दिखाता है कि कौन सी ट्रेन पकड़नी है और ट्रेन कहाँ बदलनी है।',
      journeySummaryTitle: 'आपका वर्तमान सफर',
      journeySummaryEmpty: 'अभी कोई सफर नहीं चुना गया है।',
      journeySummaryActive: 'सहेजा गया सफर',
      currentStationLabel: 'आप अभी यहाँ हैं',
      openPlannerAction: 'मेरा रास्ता दिखाएं',
      openRecoveryAction: 'स्टेशन छूट गया? यहाँ दबाएं',
      primaryActionsTitle: 'मदद के आसान तरीके',
      visualNavTitle: 'बोर्ड का फोटो पढ़ें',
      visualNavDesc: 'स्टेशन बोर्ड, नक्शा या लिफ़्ट साइन का फोटो खींचें। हम आसान हिन्दी में समझाएंगे।',
      visualNavCta: 'फोटो खींचें / चुनें',
      assistantTitle: 'मदद पूछें',
      assistantDesc: 'स्टेशन, लिफ़्ट या रास्ते के बारे में कोई भी सवाल पूछें।',
      assistantCta: 'सवाल पूछें',
      preferencesSummaryTitle: 'आपकी भाषा और सुविधा',
      editPreferencesCta: 'बदलें',
      activeProfileLabel: 'यात्री प्रकार',
      activeAccessibilityLabel: 'आपकी सुविधा',
      noAccessibilityFlags: 'सामान्य दृश्य',
      featureAvailabilityTitle: 'अभी क्या उपलब्ध है',
      featureAvailabilityDesc: 'रास्ता खोजक, फोटो पाठक, सवाल मदद और भटकने पर मदद तैयार है।',
      connectivityTitle: 'कनेक्शन',
      networkLabel: 'इंटरनेट',
      backendHealthLabel: 'ऐप सर्वर',
      geminiServiceLabel: 'स्मार्ट मददगार',
      transitDataLabel: 'मेट्रो नक्शा',
      responsibleAiTitle: 'सुरक्षित और सच्ची मदद',
      responsibleAiSummary: 'हम ट्रेन का समय या लिफ़्ट की हालत अपने मन से नहीं बताते। ताज़ा जानकारी स्टेशन स्टाफ से पूछें।',
      learnMoreCta: 'नियम पढ़ें',
    },
    profiles: {
      regular_commuter: {
        label: 'रोज़ाना यात्री',
        description: 'रोज़मर्रा के सफर के लिए तेज़ और आसान।',
      },
      student: {
        label: 'छात्र',
        description: 'कॉलेज और शहर के सफर के लिए आसान रास्ता।',
      },
      working_professional: {
        label: 'कामकाजी यात्री',
        description: 'साफ़ स्टेशन और ट्रेन बदलने की जानकारी।',
      },
      senior_citizen: {
        label: 'बुजुर्ग / वरिष्ठ',
        description: 'बड़े अक्षर, आसान शब्द और लिफ़्ट की मदद।',
      },
      first_time_traveller: {
        label: 'पहली बार सफर',
        description: 'पहली बार मेट्रो में सफर करने वालों के लिए आसान मदद।',
      },
      tourist: {
        label: 'मेहमान / पर्यटक',
        description: 'हिन्दी, मराठी या अंग्रेज़ी में आसान मार्गदर्शन।',
      },
      wheelchair_user: {
        label: 'व्हीलचेयर यात्री',
        description: 'सीढ़ी नहीं; सिर्फ़ लिफ़्ट और रैंप की जानकारी।',
      },
      custom: {
        label: 'मेरी अपनी पसंद',
        description: 'हर विकल्प खुद चुनें।',
      },
    },
    preferenceFlags: {
      avoidStairs: {
        label: 'सीढ़ी नहीं (लिफ़्ट चाहिए)',
        description: 'सीढ़ियों की जगह लिफ़्ट या रैंप की याद दिलाएं।',
      },
      preferStepFree: {
        label: 'व्हीलचेयर / समतल रास्ता',
        description: 'लिफ़्ट और बिना सीढ़ी वाला रास्ता पहले बताएं।',
      },
      minimizeWalking: {
        label: 'कम पैदल चलना',
        description: 'चलने की सलाह छोटी और आसान रखें।',
      },
      simplifiedInstructions: {
        label: 'आसान छोटे शब्द',
        description: 'बहुत सरल और छोटे वाक्यों में जवाब दें।',
      },
      largeText: {
        label: 'बड़े अक्षर',
        description: 'सभी अक्षर बड़े और साफ़ दिखें।',
      },
      voiceAssistance: {
        label: 'बोलकर सुनाएं',
        description: 'पढ़ने की जगह सुनने के लिए मदद दें।',
      },
    },
    preferencesPage: {
      title: 'मेरी सुविधा और भाषा',
      subtitle: 'अपनी भाषा, बड़े अक्षर या लिफ़्ट की ज़रूरत चुनें। सब अपने आप सहेजा जाता है।',
      voluntaryNoticeTitle: 'आपकी पसंद और गोपनीयता',
      voluntaryNoticeBody: 'जो आपको आसान लगे वही चुनें। सारी जानकारी सिर्फ़ आपके फ़ोन में रहती है।',
      profileSectionTitle: '1. सफर कौन कर रहा है? (एक चुनें)',
      profileSectionDesc: 'अपने हिसाब से सही विकल्प चुनें।',
      applyProfileDefaultsLabel: 'मेरी पसंद के हिसाब से आसान सेटिंग्स अपने आप चालू करें',
      accessibilitySectionTitle: '2. चलाना और आसान बनाएं',
      accessibilitySectionDesc: 'ज़रूरत के हिसाब से नीचे के बटन चालू करें।',
      languageSectionTitle: '3. अपनी भाषा चुनें',
      languageSectionDesc: 'सारे शब्द और आवाज़ इसी भाषा में आएंगे।',
      resetButton: 'सामान्य करें',
      savedBanner: 'सहेज लिया गया!',
      resetBanner: 'सेटिंग्स सामान्य हो गईं।',
      lastUpdatedLabel: 'आखिरी सहेजा गया',
      neverUpdated: 'सामान्य सेटिंग्स चालू हैं',
    },
    aiGuidance: {
      observedTitle: 'फोटो / सवाल में क्या दिखा',
      noObservations: 'कोई फोटो नहीं जोड़ा गया।',
      meaningTitle: 'आसान भाषा में मतलब',
      nextActionTitle: 'अब क्या करना है',
      noNextActions: 'अलग से कुछ करने की ज़रूरत नहीं है।',
      accessibilityTitle: 'लिफ़्ट और सुविधा की बात',
      noAccessibilityNotes: 'कोई खास बात नहीं।',
      evidenceTitle: 'यह जानकारी कहाँ से आई',
      confirmationTitle: 'स्टेशन पर इसकी पुष्टि करें',
      noUnknowns: 'सब साफ़ है।',
      clarificationTitle: 'कृपया और साफ़ फोटो या जानकारी दें',
      staffConfirmationAlert: 'लिफ़्ट चालू है या नहीं और अगली ट्रेन कब है, यह स्टेशन गार्ड या स्टाफ से ज़रूर पूछें।',
      evidenceLabels: {
        VERIFIED: 'असली नक्शा',
        OBSERVED: 'फोटो में दिखा',
        UNCONFIRMED: 'स्टाफ से पूछें',
      },
      sourceRefPrefix: 'स्रोत',
      playVoice: 'सुनें',
      stopVoice: 'बंद करें',
      voiceUnavailable: 'इस फ़ोन में इस भाषा की आवाज़ नहीं है। कृपया नीचे लिखा हुआ पढ़ें।',
      metaModelLabel: 'मॉडल',
      metaLatencyLabel: 'समय',
      metaTokensLabel: 'टोकन',
      downgradedNote: 'बिना पुष्टि वाली बात जाँच के लिए रखी गई',
      traceTitle: 'यह जवाब कैसे बना',
      tracePreferencesLabel: 'आपकी सेटिंग्स',
      traceToolsLabel: 'नक्शा जाँच',
      traceNoTools: 'सीधे जवाब दिया गया।',
      traceUnknownsLabel: 'स्टेशन पर पूछने वाली बातें',
    },
    transit: {
      searchPlaceholder: 'नाम लिखकर खोजें…',
      searchInputPlaceholder: 'स्टेशन खोजें (जैसे: वनाज़, स्वारगेट)…',
      noStationsMatch: 'कोई स्टेशन नहीं मिला।',
      interchangeBadge: 'यहाँ ट्रेन बदलें',
      nonOperationalBadge: 'अभी बंद है',
      stopsUnit: 'स्टेशन',
      interchangeAt: 'यहाँ ट्रेन बदलें',
      sameStationBadge: 'आप वहीं हैं',
      routeUnavailableTitle: 'यहाँ से सफर शुरू नहीं हो सकता',
      documentedAccessibilityTitle: 'लिफ़्ट और रैंप जानकारी',
      liveConfirmationWarning: 'लिफ़्ट अभी चालू है या नहीं, स्टेशन स्टाफ से पूछें।',
      limitationsTitle: 'नक्शा स्रोत और जानकारी',
      dataSourceLabel: 'असली वेबसाइट',
      verifiedOnLabel: 'जाँच तिथि',
      unpopulatedMetricsNote: 'टिकट का किराया और ट्रेन का ठीक समय यहाँ नहीं दिखाया गया है — कृपया स्टेशन बोर्ड देखें।',
      skippedNoticePrefix: 'ट्रेन इस स्टेशन पर नहीं रुकती',
      showAllStops: 'सभी स्टेशनों के नाम देखें',
      hideAllStops: 'नाम छिपाएं',
      getOnLabel: 'यहाँ चढ़ें',
      getOffLabel: 'यहाँ उतरें',
      listenRoute: 'रास्ता सुनें',
      stopListen: 'आवाज़ बंद करें',
      detailsToggle: 'लिफ़्ट जानकारी और नक्शा स्रोत',
    },
    journeyPlannerPage: {
      title: 'मेट्रो रास्ता खोजें',
      subtitle: 'आप कहाँ हैं और कहाँ जाना चाहते हैं वह चुनें।',
      originLabel: 'कहाँ से (शुरुआती स्टेशन)',
      destinationLabel: 'कहाँ जाना है (आखिरी स्टेशन)',
      swapBtn: 'बदलें',
      calculateBtn: 'मेरा रास्ता दिखाएं',
      calculatingBtn: 'रास्ता देख रहे हैं…',
      startJourneyBtn: 'यह सफर सहेजें',
      journeyStartedBanner: 'सफर सहेज लिया गया! ऊपर बताए तरीके से सफर करें।',
      currentStationSectionTitle: 'बताएं कि आप अभी कहाँ हैं',
      currentStationLabel: 'आप अभी किस स्टेशन पर हैं?',
      manualLocationNotice: 'हम आपका फ़ोन लोकेशन ट्रैक नहीं करते। ज़रूरत हो तो खुद चुनें।',
      preferenceSummaryTitle: 'आपकी सुविधा',
      recoveryLinkCta: 'स्टेशन छूट गया? मदद लें',
    },
    journeyRecoveryPage: {
      title: 'स्टेशन छूट गया या भटक गए?',
      subtitle: 'घबराएं नहीं। चुनें कि आप अभी कहाँ हैं, हम वापस जाने का रास्ता दिखाएंगे।',
      scenarioLabel: '1. क्या हुआ?',
      scenarios: {
        missed_stop: {
          label: 'मेरा स्टेशन आगे निकल गया',
          description: 'मैं सही स्टेशन पर नहीं उतर पाया।',
        },
        wrong_route: {
          label: 'गलत ट्रेन पकड़ ली',
          description: 'मैं गलत दिशा या लाइन की ट्रेन में बैठ गया।',
        },
        disruption: {
          label: 'अभी आसान मदद चाहिए',
          description: 'मुझे समझ नहीं आ रहा आगे कैसे जाऊं।',
        },
      },
      currentStationLabel: '2. आप अभी किस स्टेशन पर हैं?',
      destinationLabel: '3. आपको आखिर में कहाँ जाना है?',
      calculateRecoveryBtn: 'वापस जाने का रास्ता दिखाएं',
      calculatingBtn: 'रास्ता खोज रहे हैं…',
      applyRecoveryBtn: 'यह नया सफर सहेजें',
      appliedBanner: 'नया सफर सहेज लिया गया!',
      aiExplanationTitle: 'आसान शब्दों में मदद',
      aiUnavailablePrefix: 'ऊपर रास्ता दिखाया गया है। अतिरिक्त टिप उपलब्ध नहीं है',
      noRealTimeTrainNote: 'ट्रेन में चढ़ने से पहले प्लेटफ़ॉर्म का बोर्ड देखें या स्टाफ से पूछें।',
    },
    visualNavigatorPage: {
      title: 'बोर्ड का फोटो पढ़ें',
      subtitle: 'स्टेशन बोर्ड, नक्शा या लिफ़्ट साइन का फोटो खींचें। हम आसान हिन्दी में मतलब बताएंगे।',
      privacyNote: 'पढ़ने के बाद आपका फोटो सहेजा नहीं जाता।',
      capturePhotoBtn: 'फोटो खींचें (कैमरा)',
      uploadImageBtn: 'फ़ोन से फोटो चुनें',
      replaceImageBtn: 'दूसरा फोटो लें',
      removeImageBtn: 'फोटो हटाएं',
      supportedFormatsHint: 'ऊपर बटन दबाकर साफ़ फोटो चुनें।',
      previewAlt: 'आपका फोटो',
      compressedInfo: 'फोटो तैयार है',
      journeyStageLabel: 'आप कहाँ हैं? (वैकल्पिक)',
      currentStationLabel: 'स्टेशन का नाम (वैकल्पिक)',
      currentStationPlaceholder: 'उदा. शिवाजी नगर',
      questionLabel: 'सवाल पूछें (वैकल्पिक)',
      questionPlaceholder: 'उदा. लिफ़्ट किस तरफ़ है?',
      analyzeBtn: 'मुझे यह बोर्ड समझाएं',
      analyzingBtn: 'फोटो पढ़ रहे हैं…',
      cancelBtn: 'रोकें',
      retryBtn: 'फिर से कोशिश करें',
      followUpTitle: 'इस फोटो के बारे में और पूछें',
      followUpPlaceholder: 'उदा. और छोटे शब्दों में बताएं',
      followUpBtn: 'पूछें',
      unconfiguredNotice: 'इस कंप्यूटर पर स्मार्ट मददगार कुंजी अभी सेट नहीं है।',
      noImageSelectedError: 'कृपया पहले फोटो खींचें या चुनें।',
      cancelledMessage: 'रोक दिया गया।',
    },
    assistantPage: {
      title: 'MetroMitra से पूछें',
      subtitle: 'नीचे दिए तैयार सवाल पर दबाएं या अपना सवाल लिखें।',
      contextBannerTitle: 'आपकी सेटिंग्स',
      journeyStageLabel: 'आप कहाँ हैं?',
      currentStationLabel: 'स्टेशन का नाम (वैकल्पिक)',
      currentStationPlaceholder: 'उदा. ज़िला न्यायालय',
      attachImageBtn: 'फोटो जोड़ें',
      removeAttachmentBtn: 'हटाएं',
      messageLabel: 'अपना सवाल यहाँ लिखें',
      messagePlaceholder: 'उदा. वनाज़ से स्वारगेट कैसे जाएं?',
      sendBtn: 'पूछें',
      sendingBtn: 'जवाब ढूंढ रहे हैं…',
      cancelBtn: 'रोकें',
      retryBtn: 'फिर से कोशिश करें',
      resetConversationBtn: 'नई बातचीत शुरू करें',
      emptyStateTitle: 'शुरू करने के लिए किसी सवाल पर दबाएं',
      emptyStateBody: 'आप हिन्दी, मराठी या अंग्रेज़ी में लिख सकते हैं या स्टेशन का फोटो जोड़ सकते हैं।',
      unconfiguredNotice: 'इस कंप्यूटर पर स्मार्ट मददगार कुंजी अभी सेट नहीं है।',
      youLabel: 'आप',
      assistantLabel: 'MetroMitra मददगार',
      cancelledMessage: 'रोक दिया गया।',
    },
    upcomingPage: {
      badge: 'जल्द आ रहा है',
      unavailableNoticeTitle: 'अभी शुरू नहीं हुआ है',
      unavailableNoticeBody: 'यह सुविधा जल्द शुरू होगी। हम कोई नकली जवाब नहीं दिखाते।',
      plannedCapabilitiesTitle: 'जल्द क्या मिलेगा',
      dependenciesTitle: 'तैयारी',
      geminiDependencyLabel: 'स्मार्ट मददगार',
      transitDependencyLabel: 'मेट्रो नक्शा',
      personalizedContextLabel: 'आपकी सुविधा',
      personalizedContextReady: 'सहेजी हुई और तैयार',
      backHomeCta: 'होम पर जाएं',
      customizePrefsCta: 'सेटिंग्स बदलें',
      features: {
        announcementInterpreter: {
          title: 'स्टेशन घोषणा सुनें और पढ़ें',
          subtitle: 'स्टेशन के माइक की घोषणा अपनी भाषा में साफ़ पढ़ें।',
          summary: 'स्टेशन पर बजने वाली घोषणाओं को आसान पढ़ने लायक शब्दों में दिखाएगा।',
          plannedItems: [
            'स्टेशन घोषणा की आवाज़ रिकॉर्ड करना',
            'हिन्दी, मराठी या अंग्रेज़ी में आसान मतलब',
            'प्लेटफ़ॉर्म बदलने की साफ़ सूचना',
          ],
        },
        smartAssistanceCard: {
          title: 'स्टाफ मदद कार्ड',
          subtitle: 'स्टेशन गार्ड को दिखाने के लिए बड़े अक्षरों वाला मदद कार्ड।',
          summary: 'आपको कहाँ जाना है और लिफ़्ट की मदद चाहिए यह साफ़ दिखाता है।',
          plannedItems: [
            'स्थानीय भाषाओं में बड़ा साफ़ कार्ड',
            'बिना इंटरनेट के भी दिखा सकते हैं',
            'सिर्फ़ आपकी चुनी हुई जानकारी ही दिखेगी',
          ],
        },
        issueReporting: {
          title: 'खराब लिफ़्ट या बोर्ड की शिकायत',
          subtitle: 'लिफ़्ट बंद हो या बोर्ड न हो तो बताएं।',
          summary: 'बंद लिफ़्ट या रास्ते की रुकावट को दर्ज करने में मदद करेगा।',
          plannedItems: [
            'लिफ़्ट, रैंप या बोर्ड की समस्या चुनें',
            'फ़ोटो जोड़ सकते हैं',
            'बिना नकली नंबर के साफ़ रिकॉर्ड',
          ],
        },
      },
    },
    aboutPage: {
      title: 'सुरक्षा और ऐप जानकारी',
      subtitle: 'MetroMitra AI — हर यात्री के लिए आसान और सच्ची पुणे मेट्रो मदद।',
      missionTitle: 'यह ऐप क्यों बनाया',
      missionBody:
        'पहली बार मेट्रो में बैठने वाले, बुजुर्ग, छात्र और बाहर से आए मेहमान — कोई भी हिन्दी, मराठी या अंग्रेज़ी में आसानी से सफर कर सके, इसलिए यह ऐप बनाया गया है।',
      audienceTitle: 'सबके लिए आसान',
      audienceItems: [
        'नए यात्री जिन्हें बड़े स्टेशन पर रास्ता समझने में दिक्कत होती है',
        'बुजुर्ग जिन्हें बड़े अक्षर, आवाज़ और लिफ़्ट की मदद चाहिए',
        'हिन्दी, मराठी या अंग्रेज़ी बोलने वाले छात्र और रोज़ के यात्री',
        'व्हीलचेयर यात्री जिन्हें बिना सीढ़ी का रास्ता चाहिए',
      ],
      principlesTitle: 'हमारी सुरक्षा के वादे',
      principles: [
        {
          title: 'कोई नकली समय या अंदाज़ा नहीं',
          body: 'रास्ते असली पुणे मेट्रो सूची पर आधारित हैं। फोटो धुंधला हो या लिफ़्ट की हालत पता न हो, तो हम स्टाफ से पूछने को कहते हैं।',
        },
        {
          title: 'आपकी गोपनीयता सुरक्षित',
          body: 'लॉगिन की ज़रूरत नहीं, GPS ट्रैक नहीं होता, और फोटो पढ़ने के बाद सहेजे नहीं जाते।',
        },
        {
          title: 'आपकी पसंद आपके हाथ में',
          body: 'हम फोटो देखकर कभी किसी की कमज़ोरी का अंदाज़ा नहीं लगाते।',
        },
        {
          title: 'आपकी भाषा में बोलकर मदद',
          body: 'हिन्दी, मराठी और अंग्रेज़ी में सुनें बटन से कम पढ़े-लिखे यात्री भी आसानी से समझ सकते हैं।',
        },
      ],
      architectureTitle: 'तकनीकी जानकारी (जजों के लिए)',
      architectureItems: [
        { label: 'फ्रंटएंड', value: 'React 19, Vite, TypeScript, Tailwind CSS, Browser SpeechSynthesis' },
        { label: 'बैकएंड', value: 'Node.js, Express, TypeScript, Deterministic Dijkstra Route Engine' },
        { label: 'AI इंजन', value: 'Google Gen AI SDK (@google/genai) + Native Function Calling + Evidence Validator' },
        { label: 'मेट्रो डेटा', value: 'पुणे मेट्रो पर्पल और एक्वा लाइन (punemetrorail.org)' },
      ],
    },
    common: {
      on: 'चालू',
      off: 'बंद',
      required: 'ज़रूरी',
      notRequired: 'ज़रूरी नहीं',
      available: 'तैयार',
      pending: 'जल्द',
    },
    audioPage: {
      title: 'मेट्रो घोषणा सुनें और समझें',
      subtitle: 'स्टेशन की घोषणा रिकॉर्ड करें या ऑडियो चुनें और अपनी भाषा में अर्थ पढ़ें।',
      privacyNote: 'रिकॉर्डिंग 45 सेकंड में अपने आप रुक जाती है और कभी स्थायी रूप से सहेजी नहीं जाती।',
      recordBtn: 'घोषणा रिकॉर्ड करें',
      stopRecordBtn: 'रिकॉर्डिंग रोकें',
      uploadAudioBtn: 'ऑडियो फ़ाइल चुनें',
      removeAudioBtn: 'ऑडियो हटाएं',
      supportedFormatsHint: 'WEBM, MP3, WAV, OGG, M4A, AAC, MP4 या FLAC (अधिकतम 4 MB).',
      previewLabel: 'चुना या रिकॉर्ड किया गया ऑडियो',
      questionLabel: 'सवाल (वैकल्पिक)',
      questionPlaceholder: 'जैसे: मुझे किस प्लेटफॉर्म पर इंतज़ार करना है?',
      analyzeBtn: 'घोषणा समझें',
      analyzingBtn: 'सुन रहे हैं...',
      micUnsupportedError: 'इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है। कृपया ऑडियो फ़ाइल अपलोड करें।',
      micDeniedError: 'माइक की अनुमति नहीं मिली। अनुमति दें या ऑडियो फ़ाइल अपलोड करें।',
      micNotFoundError: 'इस डिवाइस पर माइक नहीं मिला। कृपया ऑडियो फ़ाइल चुनें।',
      processingError: 'ऑडियो पढ़ा नहीं जा सका। कृपया दोबारा प्रयास करें।',
      noAudioError: 'कृपया पहले घोषणा रिकॉर्ड करें या ऑडियो फ़ाइल चुनें।',
      cancelledMessage: 'ऑडियो जांच रद्द कर दी गई।',
      clarityLabels: {
        clear: 'साफ़ आवाज़',
        partially_unclear: 'कुछ हिस्सा अस्पष्ट — पुष्टि करें',
        unclear: 'अस्पष्ट आवाज़ — स्टाफ से पूछें',
      },
      heardLanguageLabel: 'सुनी गई भाषा',
      unclearWarningTitle: 'कृपया स्टेशन स्टाफ से पुष्टि करें',
      transcriptTitle: 'क्या सुनाई दिया',
      translationTitle: 'आपकी भाषा में मतलब',
      nextActionTitle: 'आगे क्या करें',
      needsConfirmationTitle: 'अस्पष्ट या अपुष्ट विवरण',
    },
    assistanceCardPage: {
      title: 'स्टाफ को दिखाने का मदद कार्ड',
      subtitle: 'मेट्रो स्टाफ को दिखाने के लिए हिन्दी, मराठी और अंग्रेज़ी में बड़ा कार्ड बनाएं।',
      privacyNote: 'सिर्फ़ आपके चुने गए बिंदु कार्ड पर दिखते हैं। कोई अतिरिक्त जानकारी नहीं जोड़ी जाती।',
      selectNeedsTitle: 'चुनें कि आपको क्या मदद चाहिए:',
      needs: {
        finding_lift: 'लिफ़्ट ढूंढनी है',
        avoid_stairs: 'सीढ़ियों से बचना है',
        finding_platform: 'सही प्लेटफॉर्म ढूंढना है',
        ticket_instructions: 'टिकट या गेट की जानकारी समझनी है',
        finding_staff: 'मदद के लिए स्टेशन स्टाफ ढूंढना है',
        accessible_navigation: 'बिना बाधा वाला आसान रास्ता चाहिए',
        language_barrier: 'हिन्दी / मराठी / अंग्रेज़ी समझने में मदद चाहिए',
      },
      customNoteLabel: 'अतिरिक्त संदेश (वैकल्पिक)',
      customNotePlaceholder: 'जैसे: पुणे रेलवे स्टेशन प्लेटफॉर्म जाना है',
      generateBtn: 'मदद कार्ड बनाएं',
      generatingBtn: 'कार्ड बन रहा है...',
      emptySelectionError: 'कम से कम एक मदद विकल्प चुनें या छोटा नोट लिखें।',
      fullscreenBtn: 'बड़ी फुल स्क्रीन',
      exitFullscreenBtn: 'फुल स्क्रीन बंद करें',
      copyBtn: 'कॉपी करें',
      copiedBtn: 'कॉपी हो गया!',
      readAloudBtn: 'बोलकर सुनें',
      shareBtn: 'शेयर करें',
      downloadBtn: 'टेक्स्ट सेव करें',
      printBtn: 'प्रिंट करें',
      cardBannerLabel: 'यात्री मदद कार्ड',
    },
    issueReportPage: {
      title: 'स्टेशन समस्या ड्राफ़्ट',
      subtitle: 'रुके रास्ते, टूटे बोर्ड या बंद रैंप की फ़ोटो लेकर समीक्षा ड्राफ़्ट तैयार करें।',
      draftOnlyNotice: 'यह केवल आपके देखने के लिए ड्राफ़्ट है। यह अपने आप जमा नहीं होता और कोई नकली नंबर नहीं बनाता।',
      categoryLabel: 'आपने क्या समस्या देखी?',
      categories: {
        obstructed_passage: 'रास्ता रुका हुआ है',
        damaged_signage: 'बोर्ड टूटा या गायब है',
        accessibility_barrier: 'आने-जाने में बाधा',
        blocked_ramp: 'रैंप बंद है',
        unclear_passenger_info: 'भ्रामक सूचना',
        other_infrastructure: 'अन्य स्टेशन समस्या',
      },
      stationLabel: 'स्टेशन की पुष्टि करें',
      stationPlaceholder: 'स्टेशन चुनें',
      descriptionLabel: 'संक्षिप्त नोट (वैकल्पिक)',
      descriptionPlaceholder: 'जैसे: गेट 2 के पास रैंप पर सामान रखा है',
      generateBtn: 'ड्राफ़्ट रिपोर्ट बनाएं',
      generatingBtn: 'ड्राफ़्ट बन रहा है...',
      noImageError: 'कृपया पहले फ़ोटो लें या अपलोड करें।',
      noStationError: 'कृपया पहले स्टेशन चुनें।',
      draftBadge: 'समीक्षा ड्राफ़्ट — अपने आप जमा नहीं होगा',
      observedTitle: 'फ़ोटो में क्या दिखा',
      impactTitle: 'यात्रियों पर असर',
      summaryTitle: 'ड्राफ़्ट सारांश',
      correctiveActionTitle: 'सुझाई गई जांच / सुधार',
      unconfirmedTitle: 'जो फ़ोटो में नहीं दिखा / अपुष्ट',
      reviewConfirmLabel: 'कॉपी या शेयर करने से पहले मैंने यह ड्राफ़्ट, स्टेशन और फ़ोटो का विवरण जांच लिया है।',
    },
    offlineCard: {
      title: 'ऑफ़लाइन सहेजी गई यात्रा',
      staleNoticeBadge: 'पहले सहेजी गई जानकारी',
      savedAtLabel: 'सहेजा गया समय',
      accessibilityLabel: 'सहेजी गई सुविधा जानकारी',
      retryConnectionBtn: 'कनेक्शन जांचें',
      emptyTitle: 'इंटरनेट बंद है',
      emptyBody: 'अभी कोई यात्रा सहेजी नहीं गई है। ऑनलाइन होने पर मार्ग खोजने से वह ऑफ़लाइन भी दिखेगा।',
      aiOfflineDisabledNote: 'बिना इंटरनेट Gemini AI नहीं चल सकता। पहले सहेजा गया मार्ग उपलब्ध है।',
      viewSavedJourneyCta: 'सहेजी गई ऑफ़लाइन यात्रा देखें',
    },
    lastMile: {
      title: 'उतरने के बाद आगे का रास्ता',
      honestyNote: 'उतरने वाला स्टेशन Google Maps में खुलेगा। बस या पैदल का किराया/समय यहां सहेजा नहीं गया है।',
      openGoogleMapsBtn: 'Google Maps में खोलें',
    },
    voiceSearch: {
      speakTripBtn: 'बोलकर खोजें',
      stopListeningBtn: 'सुन रहे हैं... रोकें',
      speakOriginAria: 'शुरुआती स्टेशन बोलें',
      speakDestinationAria: 'मंज़िल स्टेशन बोलें',
      speakStationBtn: 'बोलें',
      listeningPrompt: 'दोनों स्टेशन बोलें, जैसे "वनाज़ से स्वारगेट" या "पीसीएमसी से शिवाजीनगर"...',
      listeningSinglePrompt: 'स्टेशन का नाम साफ़ बोलें...',
      heardPrefix: 'सुना गया',
      matchedTripMsg: 'मिला हुआ मार्ग',
      matchedStationMsg: 'चुना गया स्टेशन',
      noMatchError: 'बोले गए शब्दों से पुणे मेट्रो स्टेशन नहीं पहचाना गया। कृपया दोबारा बोलें या सूची से चुनें।',
      micDeniedError: 'माइक की अनुमति नहीं मिली। ब्राउज़र सेटिंग्स में अनुमति दें या सूची से चुनें।',
      unsupportedError: 'इस ब्राउज़र में वॉइस सर्च उपलब्ध नहीं है। कृपया Chrome, Edge का उपयोग करें या सूची से चुनें।',
    },
    cameraModal: {
      title: 'कैमरा फ़ोटो',
      startingCamera: 'कैमरा शुरू हो रहा है...',
      captureBtn: 'फ़ोटो खींचें',
      switchCameraBtn: 'कैमरा बदलें',
      useFileFallbackBtn: 'फ़ोन से फ़ोटो चुनें',
      closeBtn: 'बंद करें',
      permissionDeniedError: 'कैमरा अनुमति नहीं मिली। कृपया अनुमति दें या फ़ोन से फ़ोटो चुनें।',
      noCameraError: 'इस डिवाइस पर कैमरा नहीं मिला। कृपया फ़ोन से फ़ोटो चुनें।',
      unsupportedError: 'इस ब्राउज़र में लाइव कैमरा उपलब्ध नहीं है। कृपया फ़ोन से फ़ोटो चुनें।',
    },
  },
};
