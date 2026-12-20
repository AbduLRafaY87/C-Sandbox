#include <stdio.h>

int main()
{
    int a = 5, b = 3, c = 0;

    printf("%d\n", a > b && b > c);
    printf("%d\n", a < b || c);
    printf("%d\n", !c);
    printf("%d\n", !(a == 5) || b != 3);
    printf("%d\n", a > b > c);
    return 0;
}
