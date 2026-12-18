// The list used by the Plan and Communicate tabs: a time filter, a search box, then one card per
// item with Edit and Delete. Delete asks first. Every button is at least 48 tall and says which
// item it acts on, so a screen reader never hears a bare "Edit".
import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { C, S } from '../theme';
import { AddButton } from './AddButton';
import { ConfirmationDialog } from './ConfirmationDialog';
import { Chip, InlineError, PrimaryButton } from './UI';

/** One row of the list. */
export interface ManageItem {
  id: string;
  title: string;
  /** A second line, e.g. "Fri 15 Jan · 09:00–10:00". */
  detail?: string;
}

/** Props of ManageList. */
export interface ManageListProps<F extends string> {
  title: string;
  /** Filter chips; leave out when `picker` is given. */
  filters?: readonly { id: F; label: string }[];
  filter?: F;
  onFilter?: (next: F) => void;
  /** A control shown in place of the chips, e.g. a day picker. */
  picker?: React.ReactNode;
  search: string;
  onSearch: (text: string) => void;
  /** e.g. "Search activities". */
  searchLabel: string;
  /** Null while loading. */
  items: readonly ManageItem[] | null;
  error?: string | null;
  onRetry?: () => void;
  /** Shown when nothing matches. */
  empty: string;
  onEdit: (id: string) => void;
  /** Called after the student confirmed Delete. */
  onDelete: (id: string) => void;
  /** e.g. "Delete activity". */
  deleteLabel: string;
  /** A note shown above the list, e.g. "“Lab” deleted.". */
  notice?: string | null;
  /** The round "+" on the title row (My activities). */
  onAdd?: () => void;
  /** More buttons on the title row, left of the "+" (e.g. NUSMods). */
  titleButtons?: React.ReactNode;
  /** Extra buttons under the title, e.g. "+ My phrase". */
  actions?: React.ReactNode;
}

/**
 * The filter, search and list.
 * @param props - See ManageListProps.
 */
export function ManageList<F extends string>({
  title, filters, filter, onFilter, picker, search, onSearch, searchLabel, items, error, onRetry, empty,
  onEdit, onDelete, deleteLabel, notice, actions, onAdd, titleButtons,
}: ManageListProps<F>): React.JSX.Element {
  const [asking, setAsking] = useState<ManageItem | null>(null);

  return (
    <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
      <View style={[S.row, { justifyContent: 'space-between', gap: 12 }]}>
        <Text accessibilityRole="header" style={[S.h1, { flexShrink: 1 }]}>{title}</Text>
        {(titleButtons || onAdd) && (
          <View style={[S.row, { gap: 12 }]}>
            {titleButtons}
            {onAdd && <AddButton onPress={onAdd} />}
          </View>
        )}
      </View>
      {actions}
      {picker ?? (filters && onFilter && (
        <View style={S.wrap}>
          {filters.map((f) => (
            <Chip key={f.id} title={f.id === filter ? `✓ ${f.label}` : f.label} label={`Show: ${f.label}`}
              selected={f.id === filter} onPress={() => onFilter(f.id)} />
          ))}
        </View>
      ))}
      <TextInput
        accessibilityLabel={searchLabel} placeholder={searchLabel} placeholderTextColor={C.muted}
        value={search} onChangeText={onSearch} returnKeyType="search" autoCorrect={false} clearButtonMode="while-editing"
        style={[S.field, { minHeight: 48, paddingHorizontal: 14 }]} testID="list search" />

      {notice && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={S.body}>{notice}</Text>}

      {items === null && !error && (
        <View accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={{ padding: 24 }}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      )}
      {error && (
        <View style={{ gap: 12 }}>
          <InlineError>{error}</InlineError>
          {onRetry && <PrimaryButton title="Try again" variant="outline" onPress={onRetry} />}
        </View>
      )}
      {items && items.length === 0 && <Text style={S.body}>{empty}</Text>}
      {items && items.length > 0 && (
        <Text style={S.muted} accessibilityLiveRegion="polite">{`${items.length} shown`}</Text>
      )}

      {items?.map((item) => (
        <View key={item.id} style={[S.card, { gap: 10 }]} testID={`row ${item.id}`}>
          <Text style={S.h3}>{item.title}</Text>
          {item.detail && <Text style={S.muted}>{item.detail}</Text>}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <PrimaryButton title="Edit" label={`Edit ${item.title}`} variant="outline" onPress={() => onEdit(item.id)} />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton title="Delete" label={`Delete ${item.title}`} variant="outline" onPress={() => setAsking(item)} />
            </View>
          </View>
        </View>
      ))}

      <ConfirmationDialog
        visible={asking !== null}
        title={asking ? `Delete “${asking.title}”?` : ''}
        message="This can’t be undone."
        confirmLabel={deleteLabel}
        onConfirm={() => { if (asking) onDelete(asking.id); setAsking(null); }}
        onCancel={() => setAsking(null)}
      />
    </ScrollView>
  );
}
