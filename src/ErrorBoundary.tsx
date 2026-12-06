import React from "react";
import { Pressable, Text, View } from "react-native";
export class ErrorBoundary extends React.Component<
  React.PropsWithChildren<{ feature?: string }>,
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <View style={{ padding: 24 }}>
        <Text>Could not display {this.props.feature ?? 'this screen'}.</Text>
        <Pressable accessibilityRole="button" onPress={() => this.setState({ failed: false })}>
          <Text>Try again</Text>
        </Pressable>
      </View>
    ) : (
      this.props.children
    );
  }
}
