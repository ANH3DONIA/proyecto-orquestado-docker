from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(min_length=6, write_only=True)
    name = serializers.CharField(required=False, allow_blank=True)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class RegisterView(APIView):
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()
        password = serializer.validated_data['password']
        name = serializer.validated_data.get('name', '').strip()

        if User.objects.filter(username=email).exists():
            return Response(
                {'detail': 'El usuario ya existe.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            first_name=name,
        )
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'id': user.id,
                'email': user.email,
                'name': user.first_name or user.email,
                'access': str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]
    serializer_class = LoginSerializer

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()
        password = serializer.validated_data['password']

        user = authenticate(username=email, password=password)
        if user is None:
            return Response(
                {'detail': 'Credenciales inválidas.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'id': user.id,
                'email': user.email,
                'name': user.first_name or user.email,
                'access': str(refresh.access_token),
            },
            status=status.HTTP_200_OK,
        )


class UsersListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        users = list(
            User.objects.order_by('-date_joined').values('id', 'username', 'email', 'first_name', 'date_joined')
        )
        return Response({'count': len(users), 'users': users})
