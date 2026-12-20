#include <stdio.h>

int main()
{
    int x = 10;
    x += 5;
    printf("%d\n", x);
    x *= 2;
    printf("%d\n", x);
    x /= 4;
    printf("%d\n", x);
    x++;
    x -= 3;
    printf("%d\n", x);
    printf("%d\n", x % 3);
    return 0;
}
