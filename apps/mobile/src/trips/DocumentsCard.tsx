import { useCallback, useContext, useEffect, useState } from 'react';
import { useBusy } from '@postcards/app';
import { Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { DOCUMENTS_MAX_BYTES, type TripDocument } from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import type { PhoneAddResult, PickedPhoneFile } from '../documents';
import { useI18n } from '../i18n';
import { documents } from '../repositories';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Card, CardOnOwnPage } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { MoreButton } from '../ui/MoreButton';
import { showMenu } from '../ui/ActionMenu';

/**
 * "Belgeler" on the phone (Phase 3.5 spec §5.4, the owner's Stitch design): tickets, vouchers and
 * QR screenshots from the camera, the photos or the files app, kept on this phone only. A tap
 * opens the phone's own preview (Quick Look on iOS).
 */
export function DocumentsCard({
  tripId,
  onRemoved,
}: {
  tripId: string;
  onRemoved: (text: string, undo: () => void) => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const t = messages.documents;
  const ownPage = useContext(CardOnOwnPage);
  const [list, setList] = useState<TripDocument[]>([]);
  const [problem, setProblem] = useState<string>();
  const [used, setUsed] = useState(0);
  const reload = useCallback(() => {
    void documents.list(tripId).then(setList);
    void documents.usage().then(setUsed);
  }, [tripId]);
  const size = (bytes: number) =>
    bytes < 1024 * 1024
      ? format(t.kb, { count: Math.max(1, Math.round(bytes / 1024)).toLocaleString(locale) })
      : format(t.mb, {
          count: (bytes / (1024 * 1024)).toLocaleString(locale, { maximumFractionDigits: 1 }),
        });
  useEffect(reload, [reload]);

  const say = (result: PhoneAddResult, name: string) => {
    if (result.ok) return setProblem(undefined);
    setProblem(format(t.refused[result.reason], { name }));
  };
  // Copying a file takes a moment: the button waits, and a second file waits for the first.
  const { busy, run } = useBusy();
  const addPicked = async (picked: PickedPhoneFile | undefined) => {
    if (!picked) return;
    await run(async () => {
      try {
        say(await documents.add(tripId, picked), picked.name);
      } catch {
        // The phone refused to copy it (storage full…): say so, as on the web.
        setProblem(t.saveFailed);
      }
      reload();
    });
  };
  const fromCamera = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return;
    const shot = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
    const asset = shot.canceled ? undefined : shot.assets[0];
    if (asset)
      await addPicked({
        uri: asset.uri,
        name: asset.fileName ?? `foto-${Date.now()}.jpg`,
        type: asset.mimeType ?? 'image/jpeg',
        size: asset.fileSize ?? new File(asset.uri).size,
      });
  };
  const fromPhotos = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (asset)
      await addPicked({
        uri: asset.uri,
        name: asset.fileName ?? `foto-${Date.now()}.jpg`,
        type: asset.mimeType ?? 'image/jpeg',
        size: asset.fileSize ?? new File(asset.uri).size,
      });
  };
  const fromFiles = async () => {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (asset)
      await addPicked({
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType ?? '',
        size: asset.size ?? new File(asset.uri).size,
      });
  };
  const add = () =>
    showMenu(t.title, undefined, [
      { text: t.fromCamera, onPress: () => void fromCamera() },
      { text: t.fromPhotos, onPress: () => void fromPhotos() },
      { text: t.fromFiles, onPress: () => void fromFiles() },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);
  const open = (document: TripDocument) => {
    const uri = documents.uri(document.id);
    if (!uri) return;
    void new File(uri).preview().catch(() => setProblem(t.noPreview));
  };
  /**
   * The phone's share sheet (2026-12-10): AirDrop, "Dosyalar'a kaydet", mail… so a copy can be
   * kept elsewhere, since documents stay on this phone.
   */
  const share = (document: TripDocument) => {
    const uri = documents.uri(document.id);
    if (!uri) return;
    void Share.share({ url: uri, title: document.name }).catch(() => setProblem(t.noPreview));
  };
  const menu = (document: TripDocument) =>
    showMenu(document.name, undefined, [
      { text: format(t.openLabel, { name: document.name }), onPress: () => open(document) },
      { text: t.share, onPress: () => share(document) },
      {
        text: t.remove,
        style: 'destructive',
        onPress: () =>
          void documents.remove(document.id).then((removed) => {
            reload();
            if (removed)
              onRemoved(
                format(t.removed, { name: removed.name }),
                () => void documents.restore(removed).then(reload),
              );
          }),
      },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);

  // On its own page (2026-12-11 design): one card with one "Belge ekle", and the note under it.
  if (ownPage)
    return (
      <>
        <View
          style={[styles.page, { backgroundColor: colors.surface, shadowColor: colors.primary }]}
        >
          <View style={styles.pageHead}>
            <View style={[styles.pageIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Icon name="folder-open" size={20} color={colors.accentText} />
            </View>
            <View style={styles.pageText}>
              <Text style={[styles.pageTitle, { color: colors.accentText }]}>{t.pageTitle}</Text>
              <Text style={[styles.pageBody, { color: colors.textMuted }]}>{t.empty}</Text>
            </View>
          </View>
          <View style={styles.grid}>
            {list.map((document) => {
              const image = document.type.startsWith('image/') && !document.type.includes('hei');
              const uri = image ? documents.uri(document.id) : undefined;
              return (
                <Pressable
                  key={document.id}
                  accessibilityRole="button"
                  accessibilityLabel={format(t.openLabel, { name: document.name })}
                  onPress={() => open(document)}
                  onLongPress={() => menu(document)}
                  // Shows the tap at once (2026-12-11: "seçtiğim anlaşılmadı").
                  style={({ pressed }) => [
                    styles.tile,
                    {
                      backgroundColor: pressed ? colors.surfaceMuted : colors.background,
                      borderColor: pressed ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  {uri ? (
                    <Image source={{ uri }} style={styles.thumb} accessible={false} />
                  ) : (
                    <View
                      style={[styles.thumb, styles.icon, { backgroundColor: colors.surfaceMuted }]}
                    >
                      <Text style={[styles.small, { color: colors.accentText }]}>
                        {document.type === 'application/pdf' ? 'PDF' : 'IMG'}
                      </Text>
                    </View>
                  )}
                  <Text style={[styles.small, { color: colors.accentText }]} numberOfLines={2}>
                    {document.name}
                  </Text>
                  <MoreButton
                    label={format(messages.trips.actions, { item: document.name })}
                    onPress={() => menu(document)}
                    style={styles.more}
                  />
                </Pressable>
              );
            })}
          </View>
          {problem ? (
            <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
              {problem}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={add}
            style={[
              styles.pagePrimary,
              { backgroundColor: colors.primary, opacity: busy ? 0.6 : 1 },
            ]}
          >
            <Icon name="upload-file" size={16} color={colors.onPrimary} />
            <Text style={[styles.label, { color: colors.onPrimary }]}>
              {busy ? t.adding : t.add.replace(/^\+\s*/, '')}
            </Text>
          </Pressable>
        </View>
        <View style={[styles.pageNote, { backgroundColor: colors.surface }]}>
          <Icon name="smartphone" size={16} color={colors.textMuted} />
          <Text style={[styles.small, styles.pageText, { color: colors.textMuted }]}>
            {t.privateNote}
          </Text>
        </View>
      </>
    );
  return (
    <Card
      icon="documents"
      title={t.title}
      collapsible
      summary={list.length ? format(t.filesCount, { count: list.length }) : t.empty}
    >
      <View style={styles.grid}>
        {list.map((document) => {
          const image = document.type.startsWith('image/') && !document.type.includes('hei');
          const uri = image ? documents.uri(document.id) : undefined;
          return (
            <Pressable
              key={document.id}
              accessibilityRole="button"
              accessibilityLabel={format(t.openLabel, { name: document.name })}
              onPress={() => open(document)}
              onLongPress={() => menu(document)}
              // Shows the tap at once (2026-12-11: "seçtiğim anlaşılmadı").
              style={({ pressed }) => [
                styles.tile,
                {
                  backgroundColor: pressed ? colors.surfaceMuted : colors.background,
                  borderColor: pressed ? colors.primary : 'transparent',
                },
              ]}
            >
              {uri ? (
                <Image source={{ uri }} style={styles.thumb} accessible={false} />
              ) : (
                <View style={[styles.thumb, styles.icon, { backgroundColor: colors.surfaceMuted }]}>
                  <Text style={[styles.small, { color: colors.accentText }]}>
                    {document.type === 'application/pdf' ? 'PDF' : 'IMG'}
                  </Text>
                </View>
              )}
              <Text style={[styles.small, { color: colors.accentText }]} numberOfLines={2}>
                {document.name}
              </Text>
              <MoreButton
                label={format(messages.trips.actions, { item: document.name })}
                onPress={() => menu(document)}
                style={styles.more}
              />
            </Pressable>
          );
        })}
      </View>
      {problem ? (
        <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
          {problem}
        </Text>
      ) : null}
      {/* Said plainly, as a notice (2026-12-10): not on other devices, gone with this phone. */}
      <Text
        style={[
          styles.small,
          styles.notice,
          { color: colors.text, backgroundColor: colors.background },
        ]}
      >
        {t.privateNote}
      </Text>
      <View style={styles.row}>
        <Text style={[styles.small, styles.note, { color: colors.textMuted }]}>
          {/* The space used, once it starts to matter (half the device's share), as on the web. */}
          {used >= DOCUMENTS_MAX_BYTES / 2
            ? format(t.usage, { used: size(used), max: size(DOCUMENTS_MAX_BYTES) })
            : ''}
        </Text>
        <Button label={busy ? t.adding : t.add} onPress={add} disabled={busy} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  label: nativeTextStyles.labelMd,
  page: {
    borderRadius: 20,
    padding: 16,
    gap: 14,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  pageHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  pageIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageText: { flex: 1, gap: 4 },
  pageTitle: nativeTextStyles.titleMd,
  pageBody: nativeTextStyles.bodyMd,
  pagePrimary: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
  },
  pageNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.sm },
  more: { position: 'absolute', top: 0, right: 0 },
  tile: {
    borderWidth: 1.5,
    width: '31%',
    minHeight: nativeMinTapSize * 2,
    alignItems: 'center',
    gap: nativeSpacing.xs,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm,
  },
  thumb: {
    width: nativeMinTapSize - nativeSpacing.xs,
    height: nativeMinTapSize - nativeSpacing.xs,
    borderRadius: nativeRadii.sm,
  },
  icon: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  note: { flex: 1 },
  notice: {
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
    paddingVertical: nativeSpacing.sm,
    overflow: 'hidden',
  },
  small: nativeTextStyles.labelSm,
});
