#include <stdio.h>

int main()
{
    int a = 17, b = 5;
    float x = 17;

    printf("%d\n", a / b);
    printf("%d\n", a % b);
    printf("%.2f\n", x / b);
    printf("%.1f\n", (float)(a / b));
    printf("%.1f\n", (float)a / b);
    return 0;
}
