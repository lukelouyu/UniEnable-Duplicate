// An honest stand-in for a Home action that isn't built yet (Navigate, Find facilities, Audio help).
import React, { useEffect } from 'react';
import { AccessibilityInfo, ScrollView, Text } from 'react-native';
import { BackButton } from '../components/FormFields';
import { S } from '../theme';

/** Props of UnavailableScreen. */
export interface UnavailableScreenProps {
  /** The feature's name, as on its Home button. */
  feature: string;
  onBack: () => void;
}

const MESSAGE = 'This isn’t available yet. It’s coming in a later version of UniEnable.';

/**
 * Says the feature isn't available yet, and is read out on open.
 * @param props - The feature name and Back.
 * @returns The screen.
 */
export function UnavailableScreen({ feature, onBack }: UnavailableScreenProps): React.JSX.Element {
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${feature}. ${MESSAGE}`);
  }, [feature]);

  return (
    <ScrollView style={S.screen} contentContainerStyle={S.scroll}>
      <Text style={S.h1} accessibilityRole="header">{feature}</Text>
      <Text style={S.body}>{MESSAGE}</Text>
      <BackButton onPress={onBack} />
    </ScrollView>
  );
}
