import 'package:socket_io_client/socket_io_client.dart' as io;
import '../constants.dart';

typedef SocketEventHandler = void Function(dynamic data);

class SocketService {
  static final SocketService _instance = SocketService._internal();
  factory SocketService() => _instance;
  SocketService._internal();

  io.Socket? _socket;
  bool get isConnected => _socket?.connected ?? false;

  final _handlers = <String, List<SocketEventHandler>>{};

  Future<void> connect(String userId, String role) async {
    if (isConnected) return;

    _socket = io.io(AppConstants.socketUrl, <String, dynamic>{
      'transports': ['websocket'],
      'autoConnect': false,
      'withCredentials': true,
    });

    _socket!.onConnect((_) {
      _socket!.emit('join', [userId, role]);
      // Re-attach stored handlers after reconnect
      _handlers.forEach((event, handlers) {
        for (final h in handlers) { _socket!.on(event, h); }
      });
    });

    _socket!.onDisconnect((_) {});
    _socket!.onConnectError((_) {});

    _socket!.connect();
  }

  void on(String event, SocketEventHandler handler) {
    _handlers.putIfAbsent(event, () => []).add(handler);
    _socket?.on(event, handler);
  }

  void off(String event, [SocketEventHandler? handler]) {
    if (handler != null) {
      _handlers[event]?.remove(handler);
      _socket?.off(event, handler);
    } else {
      _handlers.remove(event);
      _socket?.off(event);
    }
  }

  void emit(String event, dynamic data) => _socket?.emit(event, data);

  void disconnect() {
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
    _handlers.clear();
  }
}
