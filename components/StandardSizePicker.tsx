import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { observer } from 'mobx-react-lite';
import { Colors } from '@/constants/Colors';
import {
  STANDARD_SIZE_GROUPS,
  type StandardSize,
  type StandardSizeGroup,
} from '@/constants/standardSizes';
import introState from '@/state/introState';
import { track } from '@/utils/analytics';
import i18n from '@/utils/translations';

type Props = {
  /** Wizard step the sheet was opened from, for analytics (`head`, `neck`, `chest`). */
  step: string;
  /** Called after the sizes are written to `introState` (screens refresh local inch values). */
  onApplied?: (size: StandardSize) => void;
};

const GROUP_TITLE_KEYS: Record<StandardSizeGroup, string> = {
  kids: 'sizeGroupKidsAge',
  women: 'sizeGroupWomen',
  men: 'sizeGroupMen',
};

export function standardSizeName(size: StandardSize): string {
  if (size.group === 'kids') {
    return i18n.t('sizeKidsAge', { age: size.label });
  }
  return `${i18n.t(GROUP_TITLE_KEYS[size.group])} ${size.label}`;
}

/**
 * "Don't know the measurements? Pick a size" link for the first wizard steps (head, neck,
 * chest). The bottom sheet fills all three from `constants/standardSizes.ts`.
 */
export default observer(function StandardSizePicker({ step, onApplied }: Props) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [applied, setApplied] = useState<StandardSize | null>(null);

  const choose = (size: StandardSize) => {
    introState.applyStandardSize(size);
    track('size_preset_applied', { size: size.id, group: size.group, step });
    setApplied(size);
    setOpen(false);
    onApplied?.(size);
  };

  return (
    <View style={styles.root}>
      {applied ? (
        <Text style={styles.appliedNote}>
          {i18n.t('sizeAppliedNote', { size: standardSizeName(applied) })}
        </Text>
      ) : null}
      <TouchableOpacity
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        hitSlop={8}
      >
        <Text style={styles.link}>{i18n.t('sizePickerLink')}</Text>
      </TouchableOpacity>

      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <Text style={styles.title}>{i18n.t('sizePickerTitle')}</Text>
            <Text style={styles.subtitle}>{i18n.t('sizePickerHint')}</Text>
            <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
              {STANDARD_SIZE_GROUPS.map(({ group, sizes }) => (
                <View key={group} style={styles.group}>
                  <Text style={styles.groupTitle}>
                    {i18n.t(GROUP_TITLE_KEYS[group])}
                  </Text>
                  <View style={styles.chips}>
                    {sizes.map((size) => (
                      <TouchableOpacity
                        key={size.id}
                        style={styles.chip}
                        onPress={() => choose(size)}
                        accessibilityRole="button"
                        accessibilityLabel={standardSizeName(size)}
                      >
                        <Text style={styles.chipText}>{size.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.cancel}
              onPress={() => setOpen(false)}
              accessibilityRole="button"
            >
              <Text style={styles.cancelText}>{i18n.t('cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
    paddingHorizontal: 8,
  },
  appliedNote: {
    fontSize: 14,
    lineHeight: 19,
    color: '#6B7280',
    textAlign: 'center',
  },
  link: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.tint,
    textAlign: 'center',
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    maxHeight: '85%',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 19,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 12,
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    gap: 16,
    paddingBottom: 4,
  },
  group: {
    gap: 8,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minWidth: 56,
    backgroundColor: '#F4EFEC',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  chipText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  cancel: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.tint,
  },
});
