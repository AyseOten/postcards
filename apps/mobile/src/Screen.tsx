import {
  Children,
  useContext,
  type ComponentProps,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { ScrollView } from 'react-native-gesture-handler';
import { nativeSpacing } from '@postcards/tokens';
import { useTheme } from './theme';

/**
 * A page body under the native header (which shows its title); the content scrolls and keeps
 * to the window width (no fixed sizes).
 */
export function Screen({
  children,
  ref,
  waitFor,
  stickyHeader = false,
}: {
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof ScrollView>>;
  /** A gesture inside the page that wins over scrolling (the map's fingers). */
  waitFor?: ComponentProps<typeof ScrollView>['requireToFail'];
  /**
   * The first child stays at the top while the page scrolls: the sub-pages' "‹ Geri" header, so
   * going back never needs a scroll to the top (owner, 2026-12-11; sticky in the Stitch design).
   */
  stickyHeader?: boolean;
}) {
  const { colors } = useTheme();
  // The context, not the hook: pages rendered without a provider (tests) get no inset.
  const top = useContext(SafeAreaInsetsContext)?.top ?? 0;
  // Sticky: the header band starts under the status bar and stays there; the page then handles
  // the top inset itself instead of the scroll view.
  const [first, ...rest] = Children.toArray(children);
  // An array, not a fragment: the scroll view's first child is what sticks.
  const body = stickyHeader
    ? [
        <View
          key="sticky-header"
          style={{
            backgroundColor: colors.background,
            paddingTop: top + nativeSpacing.xs,
            marginTop: -nativeSpacing.marginMobile,
          }}
        >
          {first}
        </View>,
        ...rest,
      ]
    : children;
  return (
    <ScrollView
      ref={ref}
      requireToFail={waitFor}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior={stickyHeader ? 'never' : 'automatic'}
      keyboardShouldPersistTaps="handled"
      {...(stickyHeader ? { stickyHeaderIndices: [0] } : {})}
    >
      {body}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: nativeSpacing.marginMobile, gap: nativeSpacing.sm + nativeSpacing.xs },
});
