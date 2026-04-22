"""
Calculadora AWG — URL patterns para la API
"""
from django.urls import path
from . import views

urlpatterns = [
    path('awg/', views.AWGListView.as_view(), name='awg-list'),
    path('awg/<str:awg>/', views.AWGDetailView.as_view(), name='awg-detail'),
    path('calculate/voltage-drop/', views.voltage_drop_calculate, name='voltage-drop'),
    path('recommend/', views.cable_recommendation, name='cable-recommend'),
]
