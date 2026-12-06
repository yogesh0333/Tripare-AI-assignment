import React from "react";
import { Pressable, Text, View } from "react-native";
export class ErrorBoundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <View style={{ padding: 24 }}>
        <Text>Something went wrong displaying this screen.</Text>
        <Pressable onPress={() => this.setState({ failed: false })}>
          <Text>Try again</Text>
        </Pressable>
      </View>
    ) : (
      this.props.children
    );
  }
}
